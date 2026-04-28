-- 24_add_thumbnail_to_courses.sql
-- Finalidade: Adicionar a coluna thumbnail_url ausente na tabela de cursos e sincronizar os schemas.

-- 1. Adicionar no schema PUBLIC (Produção/Base)
ALTER TABLE public.courses 
ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;

-- 2. Adicionar no schema STAGING (Homologação)
-- Nota: Como o staging é um espelho, precisamos garantir que ele também tenha a coluna.
ALTER TABLE staging.courses 
ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;

-- 3. Notificar o PostgREST para recarregar o cache do schema
-- Isso ajuda a resolver o erro "Could not find column in schema cache" imediatamente.
NOTIFY pgrst, 'reload schema';
