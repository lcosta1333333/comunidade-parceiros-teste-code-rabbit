-- 38_create_learning_paths.sql
-- Cria tabelas para suportar trilhas de aprendizado (learning paths)

-- 1. Tabela de trilhas de aprendizado
CREATE TABLE IF NOT EXISTS public.learning_paths (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  description text,
  is_published boolean DEFAULT false NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Tabela de relacionamento: trilhas <-> cursos (muitos para muitos, ordenado)
CREATE TABLE IF NOT EXISTS public.path_courses (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  path_id uuid REFERENCES public.learning_paths(id) ON DELETE CASCADE NOT NULL,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE NOT NULL,
  sequence integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(path_id, course_id)
);

-- 3. Habilitar RLS
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.path_courses ENABLE ROW LEVEL SECURITY;

-- 4. Políticas de RLS para learning_paths

-- 4.1 SELECT: Usuários autenticados podem ver trilhas publicadas
DROP POLICY IF EXISTS "Trilhas publicadas são visíveis para todos" ON public.learning_paths;
CREATE POLICY "Trilhas publicadas são visíveis para todos"
ON public.learning_paths FOR SELECT
TO authenticated
USING (is_published = true OR EXISTS (
  SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
));

-- 4.2 INSERT/UPDATE/DELETE: Apenas admins podem gerenciar trilhas
DROP POLICY IF EXISTS "Admins podem gerenciar trilhas" ON public.learning_paths;
CREATE POLICY "Admins podem gerenciar trilhas"
ON public.learning_paths FOR ALL
TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
));

-- 5. Políticas de RLS para path_courses

-- 5.1 SELECT: Usuários podem ver cursos em trilhas publicadas
DROP POLICY IF EXISTS "Cursos em trilhas publicadas são visíveis" ON public.path_courses;
CREATE POLICY "Cursos em trilhas publicadas são visíveis"
ON public.path_courses FOR SELECT
TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.learning_paths lp
  WHERE lp.id = path_courses.path_id
  AND (lp.is_published = true OR EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  ))
));

-- 5.2 INSERT/UPDATE/DELETE: Apenas admins podem gerenciar cursos nas trilhas
DROP POLICY IF EXISTS "Admins podem gerenciar cursos nas trilhas" ON public.path_courses;
CREATE POLICY "Admins podem gerenciar cursos nas trilhas"
ON public.path_courses FOR ALL
TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
));

-- 6. Índices para performance
CREATE INDEX IF NOT EXISTS idx_path_courses_path_id ON public.path_courses(path_id);
CREATE INDEX IF NOT EXISTS idx_path_courses_course_id ON public.path_courses(course_id);
CREATE INDEX IF NOT EXISTS idx_learning_paths_is_published ON public.learning_paths(is_published);
