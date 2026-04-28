-- 36_add_lesson_materials.sql
-- Adiciona suporte a materiais de apoio (links e arquivos) para as aulas

-- 1. Criar a tabela de materiais de apoio
CREATE TABLE IF NOT EXISTS public.lesson_materials (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  lesson_id uuid REFERENCES public.lessons(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL CHECK (type IN ('file', 'link')),
  title text NOT NULL,
  url text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Criar o bucket de armazenamento para materiais se não existir
-- Nota: O Supabase pode exigir que isso seja feito via Dashboard ou API, 
-- mas deixamos o SQL aqui para referência e tentativa.
INSERT INTO storage.buckets (id, name, public) 
VALUES ('course-materials', 'course-materials', true)
ON CONFLICT (id) DO NOTHING;

-- 3. Habilitar RLS
ALTER TABLE public.lesson_materials ENABLE ROW LEVEL SECURITY;

-- 4. Políticas de RLS para lesson_materials

-- 4.1 Visualização: Qualquer usuário autenticado pode ver materiais de aulas de cursos publicados
DROP POLICY IF EXISTS "Materiais são visíveis para alunos" ON public.lesson_materials;
CREATE POLICY "Materiais são visíveis para alunos" 
ON public.lesson_materials FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.lessons l
    JOIN public.modules m ON m.id = l.module_id
    JOIN public.courses c ON c.id = m.course_id
    WHERE l.id = lesson_materials.lesson_id 
    AND (c.is_published = true OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true))
  )
);

-- 4.2 Gerenciamento: Apenas admins podem gerenciar materiais
DROP POLICY IF EXISTS "Admins podem gerenciar materiais" ON public.lesson_materials;
CREATE POLICY "Admins podem gerenciar materiais" 
ON public.lesson_materials FOR ALL 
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

-- 5. Políticas de RLS para Storage (bucket course-materials)

DROP POLICY IF EXISTS "Course materials are publicly accessible" ON storage.objects;
CREATE POLICY "Course materials are publicly accessible" 
ON storage.objects FOR SELECT 
USING ( bucket_id = 'course-materials' );

DROP POLICY IF EXISTS "Admins can upload course materials" ON storage.objects;
CREATE POLICY "Admins can upload course materials" 
ON storage.objects FOR INSERT 
WITH CHECK (
  bucket_id = 'course-materials' AND 
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true)
);

DROP POLICY IF EXISTS "Admins can delete course materials" ON storage.objects;
CREATE POLICY "Admins can delete course materials" 
ON storage.objects FOR DELETE 
USING (
  bucket_id = 'course-materials' AND 
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true)
);
