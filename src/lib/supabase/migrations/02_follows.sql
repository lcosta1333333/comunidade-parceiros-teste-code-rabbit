-- ==============================================
-- MIGRAÇÃO 02: Sistema de Follows
-- Executar no SQL Editor do Supabase
-- ==============================================

-- 1. CRIAR TABELA FOLLOWS
-- ----------------------------------------------
CREATE TABLE IF NOT EXISTS public.follows (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at  timestamptz DEFAULT now(),

  -- Restrições de negócio
  CONSTRAINT no_self_follow CHECK (follower_id != following_id),
  CONSTRAINT unique_follow UNIQUE (follower_id, following_id)
);

-- Índices para performance nas queries de followers/following
CREATE INDEX IF NOT EXISTS idx_follows_follower_id  ON public.follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following_id ON public.follows(following_id);

-- 2. ROW LEVEL SECURITY
-- ----------------------------------------------
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

-- Qualquer usuário autenticado pode ler follows
CREATE POLICY "follows_select" ON public.follows
  FOR SELECT USING (true);

-- Apenas o próprio usuário pode criar um follow
CREATE POLICY "follows_insert" ON public.follows
  FOR INSERT WITH CHECK (auth.uid() = follower_id);

-- Apenas o próprio usuário pode remover um follow
CREATE POLICY "follows_delete" ON public.follows
  FOR DELETE USING (auth.uid() = follower_id);
