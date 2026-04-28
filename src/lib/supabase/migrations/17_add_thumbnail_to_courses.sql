-- 17_add_thumbnail_to_courses.sql
-- Adiciona suporte a capa/miniatura nos cursos

ALTER TABLE public.courses 
ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;

COMMENT ON COLUMN public.courses.thumbnail_url IS 'URL da imagem de capa do curso';
