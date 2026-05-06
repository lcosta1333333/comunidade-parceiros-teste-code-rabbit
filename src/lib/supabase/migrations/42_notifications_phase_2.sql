-- ==========================================
-- 42_notifications_phase_2.sql
-- Fase 2: Notificações Sociais e Gamificação
-- Triggers para: likes, comments, follows, campaigns, rank_up
-- ==========================================

-- ====== 1. TRIGGER: post_liked ======
CREATE OR REPLACE FUNCTION public.on_post_liked()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post_author_id UUID;
  v_post_title TEXT;
  v_liker_name TEXT;
BEGIN
  -- Buscar informações do post
  SELECT p.author_id::UUID, p.title
  INTO v_post_author_id, v_post_title
  FROM public.posts p
  WHERE p.id = NEW.post_id::UUID;

  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  -- Guard: não notificar se o próprio autor curtiu
  IF NEW.user_id::UUID = v_post_author_id THEN
    RETURN NEW;
  END IF;

  -- Anti-spam: verificar se já há notificação de like nas últimas 24h
  IF EXISTS (
    SELECT 1 FROM public.notifications
    WHERE user_id = v_post_author_id
      AND actor_id = NEW.user_id::UUID
      AND type = 'post_liked'
      AND target_id = NEW.post_id::UUID
      AND created_at > NOW() - INTERVAL '24 hours'
  ) THEN
    RETURN NEW;
  END IF;

  -- Buscar nome de quem curtiu
  SELECT name INTO v_liker_name FROM public.profiles WHERE id = NEW.user_id::UUID;

  -- Inserir notificação
  INSERT INTO public.notifications (
    user_id, actor_id, type, target_id, title, message, link
  )
  VALUES (
    v_post_author_id,
    NEW.user_id::UUID,
    'post_liked',
    NEW.post_id::UUID,
    '❤️ Alguém curtiu seu post!',
    COALESCE(v_liker_name, 'Alguém') || ' curtiu seu post "' || v_post_title || '"',
    '/feed?post=' || NEW.post_id::UUID
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trig_post_liked ON public.likes;
CREATE TRIGGER trig_post_liked
  AFTER INSERT ON public.likes
  FOR EACH ROW
  EXECUTE FUNCTION public.on_post_liked();

-- ====== 2. TRIGGER: post_commented ======
CREATE OR REPLACE FUNCTION public.on_post_commented()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post_author_id UUID;
  v_post_title TEXT;
  v_commenter_name TEXT;
BEGIN
  -- Buscar informações do post
  SELECT p.author_id::UUID, p.title
  INTO v_post_author_id, v_post_title
  FROM public.posts p
  WHERE p.id = NEW.post_id::UUID;

  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  -- Guard: não notificar se o próprio autor comentou no próprio post
  IF NEW.author_id::UUID = v_post_author_id THEN
    RETURN NEW;
  END IF;

  -- Nome de quem comentou
  v_commenter_name := COALESCE(NEW.author_name, 'Alguém');

  -- Inserir notificação
  INSERT INTO public.notifications (
    user_id, actor_id, type, target_id, title, message, link
  )
  VALUES (
    v_post_author_id,
    NEW.author_id::UUID,
    'post_commented',
    NEW.post_id::UUID,
    '💬 Novo comentário!',
    v_commenter_name || ' comentou no seu post "' || v_post_title || '"',
    '/feed?post=' || NEW.post_id::UUID
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trig_post_commented ON public.comments;
CREATE TRIGGER trig_post_commented
  AFTER INSERT ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.on_post_commented();

-- ====== 3. TRIGGER: new_follower ======
CREATE OR REPLACE FUNCTION public.on_new_follower()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_follower_name TEXT;
BEGIN
  -- Buscar nome de quem seguiu
  SELECT name INTO v_follower_name
  FROM public.profiles
  WHERE id = NEW.follower_id::UUID;

  IF NOT FOUND THEN
    v_follower_name := 'Alguém';
  END IF;

  -- Inserir notificação
  INSERT INTO public.notifications (
    user_id, actor_id, type, target_id, title, message, link
  )
  VALUES (
    NEW.following_id::UUID,
    NEW.follower_id::UUID,
    'new_follower',
    NEW.follower_id::UUID,
    '👥 Novo seguidor!',
    v_follower_name || ' começou a seguir você',
    '/profile/' || NEW.follower_id::UUID
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trig_new_follower ON public.follows;
CREATE TRIGGER trig_new_follower
  AFTER INSERT ON public.follows
  FOR EACH ROW
  EXECUTE FUNCTION public.on_new_follower();

-- ====== 4. TRIGGER: new_campaign (Broadcast para todos) ======
-- Quando uma campanha muda de status para 'active', notificar todos os usuários
CREATE OR REPLACE FUNCTION public.on_new_campaign()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Guard: apenas quando status muda para 'active'
  IF OLD.status IS NOT DISTINCT FROM NEW.status OR NEW.status != 'active' THEN
    RETURN NEW;
  END IF;

  -- Idempotência: evitar duplicação se trigger rodou múltiplas vezes
  IF EXISTS (
    SELECT 1 FROM public.notifications
    WHERE type = 'new_campaign'
      AND target_id = NEW.id::UUID
      AND created_at > NOW() - INTERVAL '10 seconds'
  ) THEN
    RETURN NEW;
  END IF;

  -- Fan-out: inserir notificação para TODOS os usuários
  -- usando INSERT INTO ... SELECT para evitar loops
  INSERT INTO public.notifications (
    user_id, actor_id, type, target_id, title, message, link
  )
  SELECT
    p.id,
    NULL::UUID,
    'new_campaign',
    NEW.id::UUID,
    '🚀 Nova campanha disponível!',
    'Uma nova campanha "' || NEW.name || '" foi ativada. Participe e ganhe XP!',
    '/home'
  FROM public.profiles p
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trig_new_campaign ON public.campaigns;
CREATE TRIGGER trig_new_campaign
  AFTER UPDATE ON public.campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.on_new_campaign();

-- ====== 5. TRIGGER: rank_up (Gamificação) ======
-- Quando o level do usuário aumenta, notificar
CREATE OR REPLACE FUNCTION public.on_rank_up()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_level_names TEXT[] := ARRAY[
    'Iniciante',           -- 1
    'Aprendiz',            -- 2
    'Veterano',            -- 3
    'Expert',              -- 4
    'Maestro',             -- 5
    'Lendário',            -- 6
    'Vice-Líder',          -- 7
    'Líder da Comunidade'  -- 8+
  ];
  v_level_name TEXT;
BEGIN
  -- Guard: apenas quando level realmente aumenta
  IF NEW.level <= OLD.level THEN
    RETURN NEW;
  END IF;

  -- Idempotência: verificar se já há notificação recente para este level
  IF EXISTS (
    SELECT 1 FROM public.notifications
    WHERE user_id = NEW.user_id::UUID
      AND type = 'rank_up'
      AND message LIKE '%' || NEW.level || '%'
      AND created_at > NOW() - INTERVAL '1 hour'
  ) THEN
    RETURN NEW;
  END IF;

  -- Buscar nome do nível (com fallback se level > 8)
  IF NEW.level > ARRAY_LENGTH(v_level_names, 1) THEN
    v_level_name := 'Lendário';
  ELSE
    v_level_name := v_level_names[NEW.level];
  END IF;

  -- Inserir notificação de promoção
  INSERT INTO public.notifications (
    user_id, actor_id, type, target_id, title, message, link
  )
  VALUES (
    NEW.user_id::UUID,
    NULL::UUID,
    'rank_up',
    NEW.user_id::UUID,
    '🎉 Você subiu de nível!',
    'Parabéns! Você alcançou o nível ' || v_level_name || ' (' || NEW.level || '). Continue conquistando!',
    '/profile/' || NEW.user_id::UUID
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trig_rank_up ON public.user_stats;
CREATE TRIGGER trig_rank_up
  AFTER UPDATE ON public.user_stats
  FOR EACH ROW
  EXECUTE FUNCTION public.on_rank_up();

-- ====== 6. ÍNDICES de Performance para Novas Queries ======
-- Para melhorar performance das queries de notificação em massa
CREATE INDEX IF NOT EXISTS idx_notifications_type_created
  ON public.notifications(type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_actor_target
  ON public.notifications(actor_id, target_id, type, created_at DESC);
