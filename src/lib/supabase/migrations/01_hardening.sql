-- 0. Tabela Posts e Comments base (caso não existam)
CREATE TABLE IF NOT EXISTS public.posts (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  subtitle text,
  body text NOT NULL,
  author_name text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.comments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  body text NOT NULL,
  author_name text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 1. Criação da Tabela Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name text,
  avatar_url text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Atualização das Tabelas Posts e Comments (author_id)
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS author_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.comments ADD COLUMN IF NOT EXISTS author_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Backfill opcional para registros antigos ficar null no author_id temporariamente (se não quiser nuller, precisa mapear manualmente)
-- author_name mantida para fallback de posts/coments antigos.

-- 3. Trigger para Criação de Profile Automática
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, name, avatar_url)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Garantir que a trigger só é criada se não existir
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 4. IMPLEMENTAÇÃO DE RLS

-- Habilitar RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- 4.1 Profiles
DROP POLICY IF EXISTS "Perfis são visíveis para todos" ON public.profiles;
CREATE POLICY "Perfis são visíveis para todos" ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Usuários podem inserir seu próprio perfil" ON public.profiles;
CREATE POLICY "Usuários podem inserir seu próprio perfil" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Usuários podem atualizar seu próprio perfil" ON public.profiles;
CREATE POLICY "Usuários podem atualizar seu próprio perfil" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- 4.2 Posts
DROP POLICY IF EXISTS "Posts são visíveis para todos" ON public.posts;
CREATE POLICY "Posts são visíveis para todos" ON public.posts FOR SELECT USING (true);

DROP POLICY IF EXISTS "Usuários podem inserir seus próprios posts" ON public.posts;
CREATE POLICY "Usuários podem inserir seus próprios posts" ON public.posts FOR INSERT WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Usuários podem atualizar seus próprios posts" ON public.posts;
CREATE POLICY "Usuários podem atualizar seus próprios posts" ON public.posts FOR UPDATE USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "Usuários podem deletar seus próprios posts" ON public.posts;
CREATE POLICY "Usuários podem deletar seus próprios posts" ON public.posts FOR DELETE USING (auth.uid() = author_id);

-- 4.3 Comments
DROP POLICY IF EXISTS "Comentários são visíveis para todos" ON public.comments;
CREATE POLICY "Comentários são visíveis para todos" ON public.comments FOR SELECT USING (true);

DROP POLICY IF EXISTS "Usuários podem inserir seus próprios comentários" ON public.comments;
CREATE POLICY "Usuários podem inserir seus próprios comentários" ON public.comments FOR INSERT WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Usuários podem deletar seus próprios comentários" ON public.comments;
CREATE POLICY "Usuários podem deletar seus próprios comentários" ON public.comments FOR DELETE USING (auth.uid() = author_id);
