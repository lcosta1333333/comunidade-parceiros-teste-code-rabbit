-- 31_feed_images_infra.sql
-- Infraestrutura para suporte a imagens no Feed

-- 1. Alteração na Tabela de Posts
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS image_url text;

-- 2. Configuração do Bucket de Storage (Garante a existência do bucket)
INSERT INTO storage.buckets (id, name, public)
VALUES ('feed_posts', 'feed_posts', true)
ON CONFLICT (id) DO NOTHING;

-- Nota: Definimos as políticas de RLS para o bucket 'feed_posts'.

-- Limpar políticas antigas se houver
DROP POLICY IF EXISTS "Qualquer um pode ver imagens do feed" ON storage.objects;
DROP POLICY IF EXISTS "Usuários gerenciam suas próprias imagens do feed" ON storage.objects;

-- Política de Visualização: Pública (Permite ver as imagens publicadas no feed)
CREATE POLICY "Qualquer um pode ver imagens do feed"
ON storage.objects FOR SELECT
TO authenticated, anon
USING (bucket_id = 'feed_posts');

-- Política de Gestão: Restrita ao Dono (Apenas o autor pode subir/deletar na sua pasta)
CREATE POLICY "Usuários gerenciam suas próprias imagens do feed"
ON storage.objects FOR ALL
TO authenticated
USING (
    bucket_id = 'feed_posts' AND 
    (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
    bucket_id = 'feed_posts' AND 
    (storage.foldername(name))[1] = auth.uid()::text
);
