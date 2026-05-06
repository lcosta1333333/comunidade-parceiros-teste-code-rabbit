-- ==========================================
-- 39_fix_xp_duplication.sql
-- Correção crítica: Impede que um usuário ganhe XP múltiplas vezes pela mesma missão
-- ==========================================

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
  -- 1. Verificar que quem chama é admin
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = p_reviewer_id AND is_admin = true) THEN
    RAISE EXCEPTION 'permission_denied';
  END IF;

  -- 2. Buscar e travar a submission para evitar race condition (FOR UPDATE)
  SELECT * INTO v_submission
    FROM user_mission_submissions
    WHERE id = p_submission_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'submission_not_found';
  END IF;

  -- 3. Idempotência do envio atual
  IF v_submission.status = 'approved' THEN
    RAISE EXCEPTION 'already_approved';
  END IF;

  -- 4. VERIFICAÇÃO CRÍTICA: O usuário já completou esta missão através de OUTRO envio?
  IF EXISTS (
    SELECT 1 FROM user_mission_submissions 
    WHERE user_id = v_submission.user_id 
      AND mission_id = v_submission.mission_id 
      AND status = 'approved'
      AND id <> p_submission_id
  ) THEN
    RAISE EXCEPTION 'mission_already_completed';
  END IF;

  -- 5. Buscar detalhes da missão (para pegar o valor do XP)
  SELECT * INTO v_mission
    FROM campaign_missions
    WHERE id = v_submission.mission_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'mission_not_found';
  END IF;

  -- 6. ATUALIZAÇÃO 1: Status da Submission
  UPDATE user_mission_submissions SET
    status           = 'approved',
    rejection_reason = NULL,
    reviewed_at      = NOW(),
    reviewed_by      = p_reviewer_id
  WHERE id = p_submission_id;

  -- 7. ATUALIZAÇÃO 2: XP Específico da Campanha (Ranking da Season)
  INSERT INTO user_campaign_xp (user_id, campaign_id, xp_total)
    VALUES (v_submission.user_id, v_mission.campaign_id, v_mission.xp_reward)
  ON CONFLICT (user_id, campaign_id)
  DO UPDATE SET
    xp_total   = user_campaign_xp.xp_total + EXCLUDED.xp_total,
    updated_at = NOW();

  -- 8. ATUALIZAÇÃO 3: Evento de XP Global (Ranking Geral + Histórico)
  INSERT INTO events (user_id, type, points, metadata)
    VALUES (
      v_submission.user_id,
      'mission_approved',
      v_mission.xp_reward,
      jsonb_build_object(
        'mission_id',    v_mission.id,
        'mission_title', v_mission.title,
        'campaign_id',   v_mission.campaign_id,
        'submission_id', p_submission_id,
        'reviewed_by',   p_reviewer_id
      )
    );
END;
$$;
