-- 28_security_rate_limiting.sql

-- 1. Função de throttle genérica
-- Verifica se o usuário excedeu o limite de inserções nos últimos X minutos/horas.
CREATE OR REPLACE FUNCTION public.check_rate_limit()
RETURNS TRIGGER AS $$
DECLARE
  v_limit INTEGER;
  v_interval INTERVAL;
  v_count INTEGER;
BEGIN
  -- Definir limites por tabela
  IF TG_TABLE_NAME = 'posts' THEN
    v_limit := 10; -- Max 10 posts
    v_interval := interval '1 hour';
  ELSIF TG_TABLE_NAME = 'comments' THEN
    v_limit := 30; -- Max 30 comentários
    v_interval := interval '1 hour';
  ELSE
    RETURN NEW;
  END IF;

  -- Contar registros do usuário no intervalo
  EXECUTE format('SELECT count(*) FROM public.%I WHERE author_id = $1 AND created_at > (now() - $2)', TG_TABLE_NAME)
  INTO v_count
  USING NEW.author_id, v_interval;

  IF v_count >= v_limit THEN
    RAISE EXCEPTION 'Rate limit exceeded. Por favor, aguarde antes de postar novamente.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Aplicar gatilho na tabela POSTS
DROP TRIGGER IF EXISTS tr_rate_limit_posts ON public.posts;
CREATE TRIGGER tr_rate_limit_posts
  BEFORE INSERT ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.check_rate_limit();

-- 3. Aplicar gatilho na tabela COMMENTS
DROP TRIGGER IF EXISTS tr_rate_limit_comments ON public.comments;
CREATE TRIGGER tr_rate_limit_comments
  BEFORE INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.check_rate_limit();
