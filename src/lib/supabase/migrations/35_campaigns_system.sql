-- ==========================================
-- 35_campaigns_system.sql
-- Infraestrutura base para o sistema de Campanhas (Seasons)
-- ==========================================

-- 1. Tabela de Campanhas
CREATE TABLE IF NOT EXISTS public.campaigns (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  description TEXT,
  start_date  TIMESTAMPTZ NOT NULL,
  end_date    TIMESTAMPTZ NOT NULL,
  status      TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'finished')),
  rules_text  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Garantir apenas uma campanha ativa por vez
CREATE UNIQUE INDEX IF NOT EXISTS one_active_campaign ON public.campaigns (status) WHERE (status = 'active');

-- 2. Tabela de Missões da Campanha
CREATE TABLE IF NOT EXISTS public.campaign_missions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id     UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  description     TEXT,
  xp_reward       INTEGER NOT NULL DEFAULT 0,
  validation_type TEXT NOT NULL DEFAULT 'manual' CHECK (validation_type IN ('manual')),
  proof_required  BOOLEAN NOT NULL DEFAULT false,
  proof_type      TEXT CHECK (proof_type IN ('image', 'text', 'link')),
  max_completions INTEGER,
  "order"         INTEGER NOT NULL DEFAULT 0,
  status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabela de Envios de Missões (Submissions)
CREATE TABLE IF NOT EXISTS public.user_mission_submissions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mission_id   UUID NOT NULL REFERENCES public.campaign_missions(id) ON DELETE CASCADE,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  proof_data   TEXT, -- Pode ser URL da imagem, texto ou link
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at  TIMESTAMPTZ,
  reviewed_by  UUID REFERENCES public.profiles(id)
);

-- 4. Tabela de XP Acumulado na Campanha
CREATE TABLE IF NOT EXISTS public.user_campaign_xp (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  xp_total    INTEGER NOT NULL DEFAULT 0,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, campaign_id)
);

-- ==========================================
-- RLS - Row Level Security
-- ==========================================

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_mission_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_campaign_xp ENABLE ROW LEVEL SECURITY;

-- Polices para Campaigns
CREATE POLICY "Campanhas são visíveis para todos" ON public.campaigns FOR SELECT USING (true);
CREATE POLICY "Apenas admins podem gerenciar campanhas" ON public.campaigns 
  FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- Polices para Campaign Missions
CREATE POLICY "Missões são visíveis para todos" ON public.campaign_missions FOR SELECT USING (true);
CREATE POLICY "Apenas admins podem gerenciar missões" ON public.campaign_missions 
  FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- Polices para User Mission Submissions
CREATE POLICY "Usuários podem ver seus próprios envios" ON public.user_mission_submissions 
  FOR SELECT TO authenticated 
  USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Usuários podem criar seus próprios envios" ON public.user_mission_submissions 
  FOR INSERT TO authenticated 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Apenas admins podem revisar envios" ON public.user_mission_submissions 
  FOR UPDATE TO authenticated 
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- Polices para User Campaign XP
CREATE POLICY "XP é visível para todos" ON public.user_campaign_xp FOR SELECT USING (true);
CREATE POLICY "Apenas o sistema/admins gerenciam XP" ON public.user_campaign_xp 
  FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- Indexes para performance
CREATE INDEX IF NOT EXISTS campaign_missions_campaign_id_idx ON public.campaign_missions(campaign_id);
CREATE INDEX IF NOT EXISTS user_mission_submissions_user_id_idx ON public.user_mission_submissions(user_id);
CREATE INDEX IF NOT EXISTS user_mission_submissions_mission_id_idx ON public.user_mission_submissions(mission_id);
CREATE INDEX IF NOT EXISTS user_campaign_xp_user_id_idx ON public.user_campaign_xp(user_id);
CREATE INDEX IF NOT EXISTS user_campaign_xp_campaign_id_idx ON public.user_campaign_xp(campaign_id);
