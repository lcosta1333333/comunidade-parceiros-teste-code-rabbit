-- 20_add_course_thumbnails_bucket.sql
-- Cria o bucket "courses" para armazenar as capas dos treinamentos

INSERT INTO storage.buckets (id, name, public) 
VALUES ('courses', 'courses', true)
ON CONFLICT (id) DO NOTHING;

-- Configura as políticas do bucket (RLS)
CREATE POLICY "Course images are publicly accessible" 
ON storage.objects FOR SELECT 
USING ( bucket_id = 'courses' );

CREATE POLICY "Admins can upload course images" 
ON storage.objects FOR INSERT 
TO authenticated
WITH CHECK (
  bucket_id = 'courses' AND 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND is_admin = true
  )
);

CREATE POLICY "Admins can update course images" 
ON storage.objects FOR UPDATE 
TO authenticated
WITH CHECK (
  bucket_id = 'courses' AND 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND is_admin = true
  )
);

CREATE POLICY "Admins can delete course images" 
ON storage.objects FOR DELETE 
TO authenticated
USING (
  bucket_id = 'courses' AND 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND is_admin = true
  )
);
