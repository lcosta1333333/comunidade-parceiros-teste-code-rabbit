-- 30_cms_expansion.sql
-- Expansão do CMS: Novas chaves para Ranking, Onboarding e Cursos.
-- Todas as chaves usam ON CONFLICT DO NOTHING para segurança.

-- ========================================
-- RANKING (Dialog de Regras)
-- ========================================
INSERT INTO public.cms_content (id, content, category) VALUES
  ('ranking.dialog.title', 'Ranking & Gamificação', 'Ranking'),
  ('ranking.dialog.description', 'Sua autoridade na plataforma é medida pelo seu engajamento e aprendizado.', 'Ranking'),
  ('ranking.dialog.how_title', 'Como pontuar?', 'Ranking'),
  ('ranking.dialog.tiers_title', 'Tiers de Autoridade', 'Ranking'),
  ('ranking.dialog.button', 'Entendi, valeu!', 'Ranking')
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- ONBOARDING (Home — Card de Novatos)
-- ========================================
INSERT INTO public.cms_content (id, content, category) VALUES
  ('onboarding.badge', 'Guia de Início', 'Home'),
  ('onboarding.title', 'Pronto para sua primeira conquista?', 'Home'),
  ('onboarding.description', 'Complete as missões iniciais para subir de nível e desbloquear novas funcionalidades na comunidade.', 'Home'),
  ('onboarding.cta', 'Ir para próxima missão', 'Home'),
  ('onboarding.missions_title', 'Missões Atuais', 'Home')
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- CURSOS (Badge, Catálogo, Trilhas)
-- ========================================
INSERT INTO public.cms_content (id, content, category) VALUES
  ('courses.badge', 'Universidade Parceiros Promo', 'Universidade'),
  ('courses.catalog.title', 'Catálogo de Estratégias', 'Universidade'),
  ('courses.catalog.subtitle', 'Todos os treinamentos para sua escala.', 'Universidade'),
  ('courses.continue.title', 'Continuar de onde parou', 'Universidade'),
  ('courses.paths.title', 'Trilhas Recomendadas', 'Universidade')
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- HOME (Labels adicionais)
-- ========================================
INSERT INTO public.cms_content (id, content, category) VALUES
  ('hero.progress_label', 'Progresso do Nível', 'Home')
ON CONFLICT (id) DO NOTHING;
