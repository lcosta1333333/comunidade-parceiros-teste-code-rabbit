-- 23_courses_evolution.sql
-- Fase 2: Evolução da Universidade PP (Categorias, Níveis e Trilhas)

-- 1. Adicionar metadados aos cursos
ALTER TABLE public.courses 
ADD COLUMN IF NOT EXISTS category text DEFAULT 'Geral',
ADD COLUMN IF NOT EXISTS level text DEFAULT 'Iniciante', -- 'Iniciante', 'Intermediário', 'Avançado'
ADD COLUMN IF NOT EXISTS duration_minutes integer DEFAULT 0;

-- 2. Criar tabela de Trilhas de Aprendizado
CREATE TABLE IF NOT EXISTS public.learning_paths (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  description text,
  thumbnail_url text,
  badge_url text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Relacionamento Trilhas -> Cursos (Muitos para Muitos)
CREATE TABLE IF NOT EXISTS public.path_courses (
  path_id uuid REFERENCES public.learning_paths(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  "order" integer DEFAULT 0,
  PRIMARY KEY (path_id, course_id)
);

-- 4. Habilitar RLS
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.path_courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Trilhas são visíveis para todos" ON public.learning_paths;
CREATE POLICY "Trilhas são visíveis para todos" ON public.learning_paths FOR SELECT USING (true);

DROP POLICY IF EXISTS "Relacionamento de trilhas visível" ON public.path_courses;
CREATE POLICY "Relacionamento de trilhas visível" ON public.path_courses FOR SELECT USING (true);

-- 5. Atualizar a View de Cursos para incluir os novos campos
DROP VIEW IF EXISTS public.vw_courses_with_lesson_count;
CREATE OR REPLACE VIEW public.vw_courses_with_lesson_count AS
SELECT 
    c.*,
    COUNT(l.id) as lesson_count
FROM 
    public.courses c
LEFT JOIN 
    public.modules m ON c.id = m.course_id
LEFT JOIN 
    public.lessons l ON m.id = l.module_id
GROUP BY 
    c.id;

-- 6. Inserir algumas trilhas iniciais para teste (Mock)
INSERT INTO public.learning_paths (title, description)
VALUES 
  ('Trilha do Primeiro Saque', 'Tudo o que você precisa saber para sair do zero e fazer sua primeira venda em tempo recorde.'),
  ('Mestre do Tráfego Pago', 'Domine as ferramentas que trazem dinheiro no bolso: Facebook Ads, Google Ads e TikTok Ads.');
