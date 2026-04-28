-- ==========================================
-- 14_feature_flags.sql
-- Sistema de Feature Flags para o Admin CMS
-- ==========================================

CREATE TABLE IF NOT EXISTS feature_flags (
  key         TEXT PRIMARY KEY,
  enabled     BOOLEAN NOT NULL DEFAULT true,
  label       TEXT NOT NULL,
  description TEXT,
  updated_by  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE feature_flags ENABLE ROW LEVEL SECURITY;

-- Admins podem tudo
CREATE POLICY "Admins can manage feature flags"
  ON feature_flags FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Qualquer autenticado pode LER flags
CREATE POLICY "Authenticated users can read feature flags"
  ON feature_flags FOR SELECT
  USING (auth.role() = 'authenticated');

-- Flags iniciais do produto
INSERT INTO feature_flags (key, enabled, label, description) VALUES
  ('community_enabled',    true,  'Comunidade',          'Habilita a página e o feed da Comunidade'),
  ('courses_enabled',      true,  'Cursos',              'Habilita a seção de Cursos e Progresso'),
  ('ranking_enabled',      true,  'Ranking',             'Habilita a página de Ranking e gamificação'),
  ('search_enabled',       true,  'Busca Global',        'Habilita o ícone e dialog de busca global'),
  ('post_create_enabled',  true,  'Criar Posts',         'Habilita o composer de novos posts'),
  ('comments_enabled',     true,  'Comentários',         'Habilita sistema de comentários nos posts'),
  ('moderation_reports',   true,  'Denúncias',           'Habilita o botão de denunciar conteúdo'),
  ('profile_edit_enabled', true,  'Editar Perfil',       'Habilita a página de configurações/edição')
ON CONFLICT (key) DO NOTHING;
