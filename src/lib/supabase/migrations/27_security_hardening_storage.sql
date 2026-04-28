-- 27_security_hardening_storage.sql

-- 1. Limpar políticas permissivas de storage antigas
DROP POLICY IF EXISTS "Users can upload their own avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own avatars" ON storage.objects;

-- 2. Criar política restritiva para BUCKET 'avatars'
-- O path do arquivo deve começar obrigatoriamente com o UUID do usuário
CREATE POLICY "Users can only manage their own avatar path"
ON storage.objects
FOR ALL -- INSERT, UPDATE, DELETE
TO authenticated
USING (
  bucket_id = 'avatars' AND 
  (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'avatars' AND 
  (storage.foldername(name))[1] = auth.uid()::text
);

-- 3. Adicionar limite de tamanho (Max 2MB para avatars)
-- Nota: Isso é melhor feito via bucket setting, mas garantimos via RLS se necessário.
-- Para simplificar, focamos no controle de acesso ao path neste momento.

-- 4. Restrição adicional para o bucket 'courses' (Garantia de que apenas Admins toquem aqui)
DROP POLICY IF EXISTS "Admins can upload course images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update course images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete course images" ON storage.objects;

CREATE POLICY "Admins full management on courses bucket"
ON storage.objects
FOR ALL
TO authenticated
USING (
  bucket_id = 'courses' AND 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND is_admin = true
  )
)
WITH CHECK (
  bucket_id = 'courses' AND 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND is_admin = true
  )
);
