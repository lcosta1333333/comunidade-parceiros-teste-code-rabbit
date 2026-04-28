-- ==========================================
-- 11_fix_missing_profiles.sql
-- ==========================================

-- 1. BACKFILL: Criar perfis para usuários que já existem no Auth mas não no Public
-- Isso resolve o problema de usuários antigos (criados antes da trigger 01) que não salvam o nome.
INSERT INTO public.profiles (id, name, avatar_url, created_at)
SELECT 
    id, 
    COALESCE(raw_user_meta_data->>'name', split_part(email, '@', 1)),
    raw_user_meta_data->>'avatar_url',
    COALESCE(created_at, now())
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.profiles)
ON CONFLICT (id) DO NOTHING;

-- 2. GARANTIR QUE A TRIGGER ESTÁ ATIVA (Caso tenha sido desativada)
-- (Já está na 01, mas reforçar se necessário)
-- DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- CREATE TRIGGER on_auth_user_created
--   AFTER INSERT ON auth.users
--   FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 3. LOG DE SUCESSO
-- (Opcional para console)
-- SELECT count(*) FROM public.profiles;
