-- 04_ranking_system.sql
-- Sistema de Gamificação: Eventos, Pontos e Ranking

-- 1. Tabela de Likes
CREATE TABLE IF NOT EXISTS public.likes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, post_id)
);

-- 2. Tabela de Eventos
CREATE TABLE IF NOT EXISTS public.events (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL,
  points integer NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Tabela de Estatísticas de Pontos
CREATE TABLE IF NOT EXISTS public.user_stats (
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  total_points integer DEFAULT 0,
  weekly_points integer DEFAULT 0,
  monthly_points integer DEFAULT 0,
  last_updated timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Habilitar RLS
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;

-- 5. Função para atualizar stats
CREATE OR REPLACE FUNCTION public.handle_event_points() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_stats (user_id, total_points, weekly_points, monthly_points, last_updated)
  VALUES (NEW.user_id, NEW.points, NEW.points, NEW.points, now())
  ON CONFLICT (user_id) DO UPDATE SET
    total_points = user_stats.total_points + EXCLUDED.total_points,
    weekly_points = user_stats.weekly_points + EXCLUDED.weekly_points,
    monthly_points = user_stats.monthly_points + EXCLUDED.monthly_points,
    last_updated = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_event_inserted ON public.events;
CREATE TRIGGER on_event_inserted
  AFTER INSERT ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.handle_event_points();

-- 6. Gatilhos automáticos
CREATE OR REPLACE FUNCTION public.track_post_event() RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.events (user_id, type, points, metadata)
  VALUES (NEW.author_id, 'post', 10, jsonb_build_object('post_id', NEW.id));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tr_on_post_created ON public.posts;
CREATE TRIGGER tr_on_post_created AFTER INSERT ON public.posts FOR EACH ROW EXECUTE FUNCTION public.track_post_event();

CREATE OR REPLACE FUNCTION public.track_comment_event() RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.events (user_id, type, points, metadata)
  VALUES (NEW.author_id, 'comment', 5, jsonb_build_object('comment_id', NEW.id, 'post_id', NEW.post_id));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tr_on_comment_created ON public.comments;
CREATE TRIGGER tr_on_comment_created AFTER INSERT ON public.comments FOR EACH ROW EXECUTE FUNCTION public.track_comment_event();

-- 6.4 Gatilhos para ações automáticas: LIKE (Pontos para o AUTOR do post)
CREATE OR REPLACE FUNCTION public.track_like_event() 
RETURNS TRIGGER AS $$
DECLARE
  post_author_id uuid;
BEGIN
  SELECT author_id INTO post_author_id FROM public.posts WHERE id = NEW.post_id;
  IF post_author_id IS NOT NULL THEN
    INSERT INTO public.events (user_id, type, points, metadata)
    VALUES (post_author_id, 'like', 1, jsonb_build_object('post_id', NEW.post_id, 'liker_id', NEW.user_id));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tr_on_like_created ON public.likes;
CREATE TRIGGER tr_on_like_created AFTER INSERT ON public.likes FOR EACH ROW EXECUTE FUNCTION public.track_like_event();

-- 6.5 Gatilhos para ações automáticas: LESSON
CREATE OR REPLACE FUNCTION public.track_lesson_event() 
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.completed = true THEN
    INSERT INTO public.events (user_id, type, points, metadata)
    VALUES (NEW.user_id, 'lesson', 15, jsonb_build_object('lesson_id', NEW.lesson_id));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tr_on_lesson_completed ON public.user_progress;
CREATE TRIGGER tr_on_lesson_completed AFTER INSERT OR UPDATE ON public.user_progress FOR EACH ROW EXECUTE FUNCTION public.track_lesson_event();

-- 6.6 Gatilhos para ações automáticas: COURSE (100 pts ao completar todas as aulas)
-- Este gatilho é mais complexo pois depende de todas as aulas de um módulo estarem no user_progress.
-- Como implementação inicial, vamos registrar o evento de 'course_completed' manualmente ou via cron,
-- mas aqui deixamos a estrutura pronta para expansão.
