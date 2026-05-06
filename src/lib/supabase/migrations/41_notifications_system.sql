-- ==========================================
-- 41_notifications_system.sql
-- Sistema de Notificações em Tempo Real
-- Tabela genérica + Trigger para Mission Submissions
-- ==========================================

-- 1. Criar tabela notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_id    UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  type        TEXT NOT NULL,
  target_id   UUID,
  title       TEXT NOT NULL,
  message     TEXT NOT NULL,
  link        TEXT,
  is_read     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Índices para performance
CREATE INDEX IF NOT EXISTS idx_notifications_user_id
  ON public.notifications(user_id);

CREATE INDEX IF NOT EXISTS idx_notifications_unread
  ON public.notifications(user_id, created_at DESC)
  WHERE is_read = FALSE;

-- 3. Row Level Security
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Usuários veem apenas suas próprias notificações
CREATE POLICY "Usuarios podem ver suas proprias notificacoes"
  ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Usuários podem marcar como lido (update apenas is_read)
CREATE POLICY "Usuarios podem marcar como lido"
  ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND is_read = true);

-- Nenhuma INSERT ou DELETE policy — apenas server-side
-- (triggers e RPCs farão insert/delete com SECURITY DEFINER)

-- 4. RPC para marcar todas como lidas
CREATE OR REPLACE FUNCTION public.mark_all_notifications_as_read(target_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.notifications
  SET is_read = true
  WHERE user_id = target_user_id AND is_read = false;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_all_notifications_as_read(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_all_notifications_as_read(UUID) TO authenticated;

-- 5. Trigger function para alterações de status de submissions
CREATE OR REPLACE FUNCTION public.on_mission_submission_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_mission_title TEXT;
  v_campaign_name TEXT;
BEGIN
  -- Guard: apenas dispara quando status muda de fato
  IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NEW;
  END IF;

  -- Guard: apenas para approved ou rejected
  IF NEW.status NOT IN ('approved', 'rejected') THEN
    RETURN NEW;
  END IF;

  -- Idempotência: evita notificações duplicadas se trigger rodou múltiplas vezes
  IF EXISTS (
    SELECT 1 FROM public.notifications
    WHERE target_id = NEW.id
      AND type = 'mission_' || NEW.status
      AND user_id = NEW.user_id
      AND created_at > NOW() - INTERVAL '10 seconds'
  ) THEN
    RETURN NEW;
  END IF;

  -- Buscar informações da missão
  SELECT cm.title, c.name
  INTO v_mission_title, v_campaign_name
  FROM public.campaign_missions cm
  JOIN public.campaigns c ON c.id = cm.campaign_id
  WHERE cm.id = NEW.mission_id;

  IF NOT FOUND THEN
    -- Missão deletada, apenas retornar
    RETURN NEW;
  END IF;

  -- Inserir notificação apropriada
  IF NEW.status = 'approved' THEN
    INSERT INTO public.notifications (
      user_id, actor_id, type, target_id, title, message, link
    )
    VALUES (
      NEW.user_id,
      NEW.reviewed_by,
      'mission_approved',
      NEW.id,
      '🏆 Missão aprovada!',
      'Sua prova para "' || v_mission_title || '" foi aprovada. XP creditado em ' || v_campaign_name || '!',
      '/home'
    );

  ELSIF NEW.status = 'rejected' THEN
    INSERT INTO public.notifications (
      user_id, actor_id, type, target_id, title, message, link
    )
    VALUES (
      NEW.user_id,
      NEW.reviewed_by,
      'mission_rejected',
      NEW.id,
      '❌ Prova rejeitada',
      CASE
        WHEN NEW.rejection_reason IS NOT NULL AND trim(NEW.rejection_reason) != ''
        THEN 'Sua prova para "' || v_mission_title || '" foi rejeitada. Motivo: ' || NEW.rejection_reason
        ELSE 'Sua prova para "' || v_mission_title || '" foi rejeitada. Revise e tente novamente.'
      END,
      '/home'
    );
  END IF;

  RETURN NEW;
END;
$$;

-- 6. Anexar trigger na tabela user_mission_submissions
DROP TRIGGER IF EXISTS trig_mission_submission_status_change ON public.user_mission_submissions;
CREATE TRIGGER trig_mission_submission_status_change
  AFTER UPDATE ON public.user_mission_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.on_mission_submission_status_change();
