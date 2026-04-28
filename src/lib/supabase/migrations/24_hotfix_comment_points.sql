-- HOTFIX: Restauração da pontuação de comentários
-- Este script garante que todo comentário gere +5 XP automaticamente.

-- 1. Garantir que a função de rastreio exista e seja SECURITY DEFINER (Roda com privilégios de sistema)
CREATE OR REPLACE FUNCTION public.track_comment_event() 
RETURNS TRIGGER AS $$
BEGIN
  -- Insere o evento de 5 pontos para o autor do comentário
  INSERT INTO public.events (user_id, type, points, metadata)
  VALUES (NEW.author_id, 'comment', 5, jsonb_build_object('comment_id', NEW.id, 'post_id', NEW.post_id));
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Previne que erros no ranking bloqueiem a postagem do comentário
  RAISE WARNING 'Erro ao computar pontos de comentário: %', SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Recriar o Trigger de forma robusta
DROP TRIGGER IF EXISTS tr_on_comment_created ON public.comments;
CREATE TRIGGER tr_on_comment_created 
  AFTER INSERT ON public.comments 
  FOR EACH ROW 
  EXECUTE FUNCTION public.track_comment_event();

-- 3. Sincronização Retroativa (Opcional, mas recomendado para o ambiente de dev)
-- Insere pontos para comentários que ainda não têm um evento correspondente
INSERT INTO public.events (user_id, type, points, metadata)
SELECT 
    c.author_id, 
    'comment', 
    5, 
    jsonb_build_object('comment_id', c.id, 'post_id', c.post_id)
FROM public.comments c
LEFT JOIN public.events e ON (e.metadata->>'comment_id')::uuid = c.id
WHERE e.id IS NULL;

-- 4. Forçar atualização das estatísticas após a inserção retroativa
UPDATE public.user_stats us
SET 
  total_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id),
  weekly_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id AND created_at > (now() - interval '7 days')),
  monthly_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id AND created_at > (now() - interval '30 days')),
  last_updated = now();
