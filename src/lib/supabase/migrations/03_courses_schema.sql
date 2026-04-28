-- 03_courses_schema.sql
-- Migration para o sistema de cursos, módulos, aulas e progresso

-- 1. Tabela de Cursos
CREATE TABLE IF NOT EXISTS public.courses (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  description text,
  is_published boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Tabela de Módulos
CREATE TABLE IF NOT EXISTS public.modules (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  "order" integer NOT NULL
);

-- 3. Tabela de Aulas
CREATE TABLE IF NOT EXISTS public.lessons (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  module_id uuid REFERENCES public.modules(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  content text,
  "order" integer NOT NULL
);

-- 4. Tabela de Progresso do Usuário
CREATE TABLE IF NOT EXISTS public.user_progress (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  lesson_id uuid REFERENCES public.lessons(id) ON DELETE CASCADE NOT NULL,
  completed boolean DEFAULT true,
  completed_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, lesson_id)
);

-- 5. Habilitar RLS
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;

-- 6. Políticas de RLS

-- 6.1 Cursos: Leitura pública para publicados
DROP POLICY IF EXISTS "Cursos publicados são visíveis para todos" ON public.courses;
CREATE POLICY "Cursos publicados são visíveis para todos" ON public.courses FOR SELECT USING (is_published = true);

-- 6.2 Módulos: Leitura apenas de cursos publicados
DROP POLICY IF EXISTS "Módulos de cursos publicados são visíveis para todos" ON public.modules;
CREATE POLICY "Módulos de cursos publicados são visíveis para todos" ON public.modules 
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.courses 
    WHERE id = modules.course_id AND is_published = true
  )
);

-- 6.3 Aulas: Leitura apenas de cursos publicados
DROP POLICY IF EXISTS "Aulas de cursos publicados são visíveis para todos" ON public.lessons;
CREATE POLICY "Aulas de cursos publicados são visíveis para todos" ON public.lessons 
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.modules m
    JOIN public.courses c ON c.id = m.course_id
    WHERE m.id = lessons.module_id AND c.is_published = true
  )
);

-- 6.4 Progresso: Apenas o próprio usuário pode gerenciar
DROP POLICY IF EXISTS "Usuários veem seu próprio progresso" ON public.user_progress;
CREATE POLICY "Usuários veem seu próprio progresso" ON public.user_progress FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuários inserem seu próprio progresso" ON public.user_progress;
CREATE POLICY "Usuários inserem seu próprio progresso" ON public.user_progress FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuários deletam seu próprio progresso" ON public.user_progress;
CREATE POLICY "Usuários deletam seu próprio progresso" ON public.user_progress FOR DELETE USING (auth.uid() = user_id);

-- 6.5 Admin-Temporary (Permitir escrita para facilitar configuração sem roles agora)
-- Na prática, em produção, isso seria restrito a admins reais.
DROP POLICY IF EXISTS "Acesso temporário admin escrita cursos" ON public.courses;
CREATE POLICY "Acesso temporário admin escrita cursos" ON public.courses FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acesso temporário admin escrita módulos" ON public.modules;
CREATE POLICY "Acesso temporário admin escrita módulos" ON public.modules FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acesso temporário admin escrita aulas" ON public.lessons;
CREATE POLICY "Acesso temporário admin escrita aulas" ON public.lessons FOR ALL USING (true) WITH CHECK (true);
