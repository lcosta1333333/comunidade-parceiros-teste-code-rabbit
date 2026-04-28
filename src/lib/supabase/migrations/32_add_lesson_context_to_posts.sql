-- src/lib/supabase/migrations/32_add_lesson_context_to_posts.sql
-- Adiciona suporte a vínculo de aulas em posts da comunidade

ALTER TABLE public.posts 
ADD COLUMN IF NOT EXISTS course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS lesson_id uuid REFERENCES public.lessons(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS course_title text,
ADD COLUMN IF NOT EXISTS lesson_title text,
ADD COLUMN IF NOT EXISTS video_url text;

-- Comentários para documentação do schema
COMMENT ON COLUMN public.posts.course_id IS 'ID do curso vinculado ao post';
COMMENT ON COLUMN public.posts.lesson_id IS 'ID da aula vinculada ao post';
COMMENT ON COLUMN public.posts.course_title IS 'Título do curso (denormalizado para performance no feed)';
COMMENT ON COLUMN public.posts.lesson_title IS 'Título da aula (denormalizado para performance no feed)';
COMMENT ON COLUMN public.posts.video_url IS 'URL do vídeo da aula vinculada';
