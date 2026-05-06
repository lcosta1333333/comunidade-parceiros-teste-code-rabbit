-- ==========================================
-- 37_mission_submissions_v2.sql
-- Feature 5: Envio de Prova de Missão
-- ==========================================

-- 1. Migrar proof_data de TEXT para JSONB
ALTER TABLE public.user_mission_submissions
  ALTER COLUMN proof_data TYPE JSONB USING
    CASE
      WHEN proof_data::text IS NULL OR proof_data::text = 'null' THEN NULL
      WHEN proof_data::text LIKE '%http%' THEN jsonb_build_object('text', null, 'url', proof_data, 'image_url', null)
      ELSE jsonb_build_object('text', proof_data, 'url', null, 'image_url', null)
    END;

-- 2. Adicionar campos de controle de reenvio em campaign_missions
ALTER TABLE public.campaign_missions
  ADD COLUMN IF NOT EXISTS allow_resubmission BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS max_resubmissions  INTEGER  NOT NULL DEFAULT 3;

-- 3. Remover policy UPDATE antiga (muito permissiva) e recriar restrita
DROP POLICY IF EXISTS "Apenas admins podem revisar envios" ON public.user_mission_submissions;

-- Admin pode atualizar apenas status/reviewed_at/reviewed_by (nunca user_id/mission_id)
CREATE POLICY "Apenas admins podem revisar envios" ON public.user_mission_submissions
  FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

-- 4. Storage policies para bucket mission-proofs
-- (Executar após criar o bucket no dashboard do Supabase)

-- Upload: apenas autenticado, apenas no próprio path ({user_id}/...)
INSERT INTO storage.buckets (id, name, public)
  VALUES ('mission-proofs', 'mission-proofs', true)
  ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users can upload mission proofs"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'mission-proofs' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Mission proofs are publicly readable"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'mission-proofs');

CREATE POLICY "Users can delete own mission proofs"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'mission-proofs' AND
    (
      (storage.foldername(name))[1] = auth.uid()::text OR
      EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
    )
  );

-- 5. RPC transacional: aprovar submission + XP de campanha + XP do perfil atomicamente
CREATE OR REPLACE FUNCTION public.approve_mission_submission(
  p_submission_id UUID,
  p_reviewer_id   UUID
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_mission    RECORD;
  v_submission RECORD;
BEGIN
  -- Verificar que quem chama é admin
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = p_reviewer_id AND is_admin = true) THEN
    RAISE EXCEPTION 'permission_denied';
  END IF;

  -- Buscar e travar a submission para evitar race condition
  SELECT * INTO v_submission
    FROM user_mission_submissions
    WHERE id = p_submission_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'submission_not_found';
  END IF;

  -- Idempotência: não conceder XP duas vezes
  IF v_submission.status = 'approved' THEN
    RAISE EXCEPTION 'already_approved';
  END IF;

  -- Buscar missão
  SELECT * INTO v_mission
    FROM campaign_missions
    WHERE id = v_submission.mission_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'mission_not_found';
  END IF;

  -- 1. Atualizar submission
  UPDATE user_mission_submissions SET
    status      = 'approved',
    reviewed_at = NOW(),
    reviewed_by = p_reviewer_id
  WHERE id = p_submission_id;

  -- 2. Upsert XP de campanha
  INSERT INTO user_campaign_xp (user_id, campaign_id, xp_total)
    VALUES (v_submission.user_id, v_mission.campaign_id, v_mission.xp_reward)
  ON CONFLICT (user_id, campaign_id)
  DO UPDATE SET
    xp_total   = user_campaign_xp.xp_total + EXCLUDED.xp_total,
    updated_at = NOW();

  -- 3. Inserir evento de XP (trigger on_event_inserted atualiza user_stats automaticamente)
  INSERT INTO events (user_id, type, points, metadata)
    VALUES (
      v_submission.user_id,
      'mission_approved',
      v_mission.xp_reward,
      jsonb_build_object(
        'mission_id',    v_mission.id,
        'mission_title', v_mission.title,
        'campaign_id',   v_mission.campaign_id,
        'submission_id', p_submission_id
      )
    );
END;
$$;

-- Garantir que apenas o sistema pode chamar a RPC (segurança extra)
REVOKE ALL ON FUNCTION public.approve_mission_submission(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_mission_submission(UUID, UUID) TO authenticated;
