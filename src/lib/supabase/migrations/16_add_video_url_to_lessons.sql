-- 16_add_video_url_to_lessons.sql
-- Adiciona suporte a vídeo nas aulas do sistema de cursos

ALTER TABLE public.lessons 
ADD COLUMN IF NOT EXISTS video_url TEXT;

COMMENT ON COLUMN public.lessons.video_url IS 'URL do vídeo da aula (YouTube, Vimeo ou link direto MP4)';
