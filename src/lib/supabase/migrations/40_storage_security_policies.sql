-- ==========================================
-- 40_storage_security_policies.sql
-- Fase 1: Reforço de Segurança no Storage
-- Restringe uploads apenas para imagens (JPG, PNG, WEBP, GIF) com limite de 5MB
-- ==========================================

UPDATE storage.buckets
SET 
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  file_size_limit = 5242880 -- 5MB em bytes
WHERE id = 'mission-proofs';
