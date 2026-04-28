-- 25_user_moderation_fields.sql
-- Adiciona campos de banimento e suspensão ao perfil

-- 1. Novas colunas na tabela profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_banned boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS suspended_until timestamp with time zone;

-- 2. Atualizar as políticas de RLS para bloquear infratores
-- Nota: Como o Supabase não permite múltiplas condições OR de forma performática em todas as tabelas,
-- vamos criar uma função auxiliar de verificação de status.

CREATE OR REPLACE FUNCTION public.is_user_active(user_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = user_id 
    AND is_banned = false 
    AND (suspended_until IS NULL OR suspended_until < now())
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Aplicar restrição às tabelas de escrita
-- Posts
DROP POLICY IF EXISTS "Users can create posts" ON public.posts;
CREATE POLICY "Users can create posts" ON public.posts
    FOR INSERT 
    WITH CHECK (auth.uid() = author_id AND public.is_user_active(auth.uid()));

-- Comments
DROP POLICY IF EXISTS "Users can create comments" ON public.comments;
CREATE POLICY "Users can create comments" ON public.comments
    FOR INSERT 
    WITH CHECK (auth.uid() = author_id AND public.is_user_active(auth.uid()));

-- Likes
DROP POLICY IF EXISTS "Users can toggle likes" ON public.likes;
CREATE POLICY "Users can toggle likes" ON public.likes
    FOR INSERT 
    WITH CHECK (auth.uid() = user_id AND public.is_user_active(auth.uid()));

-- User Progress (Cursos)
DROP POLICY IF EXISTS "Users can update their own progress" ON public.user_progress;
CREATE POLICY "Users can update their own progress" ON public.user_progress
    FOR ALL
    USING (auth.uid() = user_id AND public.is_user_active(auth.uid()));
