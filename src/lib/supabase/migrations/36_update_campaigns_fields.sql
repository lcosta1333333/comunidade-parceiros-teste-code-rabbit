-- ==========================================
-- 36_update_campaigns_fields.sql
-- Adiciona campos extras à tabela de campanhas para o CMS
-- ==========================================

ALTER TABLE public.campaigns 
ADD COLUMN IF NOT EXISTS banner_url TEXT,
ADD COLUMN IF NOT EXISTS show_ranking BOOLEAN DEFAULT true;
