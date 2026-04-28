-- ==========================================
-- 13_storage_buckets.sql
-- ==========================================

-- Cria o bucket "avatars"
INSERT INTO storage.buckets (id, name, public) 
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Configura as políticas do bucket (RLS)
CREATE POLICY "Avatar images are publicly accessible" 
ON storage.objects FOR SELECT 
USING ( bucket_id = 'avatars' );

CREATE POLICY "Users can upload their own avatars" 
ON storage.objects FOR INSERT 
WITH CHECK (
  bucket_id = 'avatars' AND 
  auth.role() = 'authenticated'
);

CREATE POLICY "Users can update their own avatars" 
ON storage.objects FOR UPDATE 
WITH CHECK (
  bucket_id = 'avatars' AND 
  auth.role() = 'authenticated'
);
