-- 22_feed_evolution_mvp.sql
-- Fase 1: Suporte a Respostas Aninhadas e Sistema de Notificações

-- 1. Alterar tabela de comentários para suportar aninhamento (Nível 2)
ALTER TABLE public.comments 
ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE;

-- 2. Criar tabela de notificações
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL, -- 'comment', 'reply', 'mention', 'like', 'post_fixed'
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL, -- Quem gerou a notificação
  content jsonb DEFAULT '{}'::jsonb, -- Armazena metadados (ex: post_id, comment_id, snippet)
  link text, -- Para onde redirecionar ao clicar
  is_read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Habilitar RLS nas notificações
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- 4. Políticas de Segurança (RLS)
DROP POLICY IF EXISTS "Usuários podem ver suas próprias notificações" ON public.notifications;
CREATE POLICY "Usuários podem ver suas próprias notificações" 
  ON public.notifications FOR SELECT 
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuários podem atualizar suas próprias notificações" ON public.notifications;
CREATE POLICY "Usuários podem atualizar suas próprias notificações" 
  ON public.notifications FOR UPDATE 
  USING (auth.uid() = user_id);

-- 5. Função auxiliadora para marcar todas como lidas (RPC)
CREATE OR REPLACE FUNCTION public.mark_all_notifications_as_read(target_user_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE public.notifications
  SET is_read = true
  WHERE user_id = target_user_id AND is_read = false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Trigger para gerar notificações básicas (Exemplo: ao comentar em um post)
-- Nota: Para sistemas complexos, é melhor fazer via aplicação ou edge functions, 
-- mas deixaremos o alicerce aqui.

CREATE OR REPLACE FUNCTION public.notify_on_new_comment()
RETURNS trigger AS $$
DECLARE
  post_owner_id uuid;
BEGIN
  -- Se for um comentário de nível 1 (direto no post)
  IF NEW.parent_id IS NULL THEN
    SELECT author_id INTO post_owner_id FROM public.posts WHERE id = NEW.post_id;
    
    -- Não notificar se o autor do comentário for o dono do post
    IF post_owner_id != NEW.author_id THEN
      INSERT INTO public.notifications (user_id, type, actor_id, content, link)
      VALUES (
        post_owner_id, 
        'comment', 
        NEW.author_id, 
        jsonb_build_object('post_id', NEW.post_id, 'comment_id', NEW.id),
        '/comunidade?openPostId=' || NEW.post_id
      );
    END IF;
  
  -- Se for uma resposta a um comentário (Nível 2)
  ELSE
    -- Notificar o dono do comentário pai
    SELECT author_id INTO post_owner_id FROM public.comments WHERE id = NEW.parent_id;
    
    IF post_owner_id != NEW.author_id THEN
      INSERT INTO public.notifications (user_id, type, actor_id, content, link)
      VALUES (
        post_owner_id, 
        'reply', 
        NEW.author_id, 
        jsonb_build_object('post_id', NEW.post_id, 'comment_id', NEW.id, 'parent_id', NEW.parent_id),
        '/comunidade?openPostId=' || NEW.post_id
      );
    END IF;
  END IF;
  
  -- DETECÇÃO DE MENÇÕES (@nome)
  -- Buscamos perfis cujos nomes aparecem no texto precedidos por @
  INSERT INTO public.notifications (user_id, type, actor_id, content, link)
  SELECT p.id, 'mention', NEW.author_id, 
         jsonb_build_object('post_id', NEW.post_id, 'comment_id', NEW.id, 'snippet', left(NEW.body, 50)),
         '/comunidade?openPostId=' || NEW.post_id
  FROM public.profiles p
  WHERE NEW.body ~ ('@' || p.name)
    AND p.id != NEW.author_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tr_notify_on_new_comment ON public.comments;
CREATE TRIGGER tr_notify_on_new_comment
  AFTER INSERT ON public.comments
  FOR EACH ROW EXECUTE PROCEDURE public.notify_on_new_comment();

-- 7. Trigger para Notificações em Novos Posts (Menções apenas por enquanto)
CREATE OR REPLACE FUNCTION public.notify_on_new_post()
RETURNS trigger AS $$
BEGIN
  -- Detecção de menções no corpo do post
  INSERT INTO public.notifications (user_id, type, actor_id, content, link)
  SELECT p.id, 'mention', NEW.author_id, 
         jsonb_build_object('post_id', NEW.id, 'snippet', left(NEW.body, 50)),
         '/comunidade?openPostId=' || NEW.id
  FROM public.profiles p
  WHERE NEW.body ~ ('@' || p.name)
    AND p.id != NEW.author_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tr_notify_on_new_post ON public.posts;
CREATE TRIGGER tr_notify_on_new_post
  AFTER INSERT ON public.posts
  FOR EACH ROW EXECUTE PROCEDURE public.notify_on_new_post();
