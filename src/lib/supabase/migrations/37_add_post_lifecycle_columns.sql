-- 37_add_post_lifecycle_columns.sql
-- Adiciona colunas de ciclo de vida para a tabela de posts
-- (is_published, deleted_at, archived_at)
-- Posts existentes serão marcados como publicados por padrão.

-- 1. Adicionar colunas de controle de ciclo de vida
ALTER TABLE public.posts 
  ADD COLUMN IF NOT EXISTS is_published boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS deleted_at timestamp with time zone DEFAULT null,
  ADD COLUMN IF NOT EXISTS archived_at timestamp with time zone DEFAULT null;

-- 2. Backfill: garantir que todos os posts existentes sejam marcados como publicados
UPDATE public.posts 
SET is_published = true 
WHERE is_published IS NULL;

-- 3. Índice para queries de feed (posts publicados e não deletados)
CREATE INDEX IF NOT EXISTS idx_posts_feed 
  ON public.posts (created_at DESC) 
  WHERE is_published = true AND deleted_at IS NULL AND archived_at IS NULL;
