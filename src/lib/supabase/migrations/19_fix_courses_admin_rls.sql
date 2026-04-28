-- 19_fix_courses_admin_rls.sql
-- Reforça as políticas de RLS para permitir que apenas administradores gerenciem o conteúdo educacional.
-- Isso resolve o erro "new row violates row-level security policy" para usuários logados como admin.

-- 1. Habilitar RLS em todas as tabelas (garantia)
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

-- 2. Limpar políticas antigas conflitantes
DROP POLICY IF EXISTS "Acesso temporário admin escrita cursos" ON public.courses;
DROP POLICY IF EXISTS "Allow authenticated users to insert courses" ON public.courses;
DROP POLICY IF EXISTS "Allow authenticated users to update courses" ON public.courses;
DROP POLICY IF EXISTS "Allow authenticated users to delete courses" ON public.courses;

DROP POLICY IF EXISTS "Acesso temporário admin escrita módulos" ON public.modules;
DROP POLICY IF EXISTS "Acesso temporário admin escrita aulas" ON public.lessons;

-- 3. Criar políticas robustas baseadas no campo is_admin do Profile

-- 3.1 Cursos: Admins podem TUDO, outros apenas SELECT (se publicado)
CREATE POLICY "Admins podem gerenciar cursos" 
ON public.courses 
FOR ALL 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND is_admin = true
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND is_admin = true
  )
);

-- 3.2 Módulos: Admins podem TUDO
CREATE POLICY "Admins podem gerenciar módulos" 
ON public.modules 
FOR ALL 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND is_admin = true
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND is_admin = true
  )
);

-- 3.3 Aulas: Admins podem TUDO
CREATE POLICY "Admins podem gerenciar aulas" 
ON public.lessons 
FOR ALL 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND is_admin = true
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND is_admin = true
  )
);

-- 4. Garantir que a visualização (SELECT) continue funcionando para alunos (se publicado)
DROP POLICY IF EXISTS "Cursos publicados são visíveis para todos" ON public.courses;
CREATE POLICY "Cursos publicados são visíveis para todos" ON public.courses 
FOR SELECT USING (is_published = true OR (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true)));
