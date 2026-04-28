-- 05_ranking_hardening.sql
-- Reforço de segurança e integridade do Sistema de Ranking

-- 1. Adicionar reference_id para Idempotência
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS reference_id uuid;

-- 2. Constraint UNIQUE para evitar pontuação duplicada da mesma ação
-- Se já existir algum dado inconsistente, pode falhar. Usamos um index condicional ou limpamos antes se necessário.
CREATE UNIQUE INDEX IF NOT EXISTS idx_events_idempotency ON public.events (user_id, type, reference_id) WHERE reference_id IS NOT NULL;

-- 3. Atualizar Funções de Trigger

-- 3.1 POST (reference_id = NEW.id)
CREATE OR REPLACE FUNCTION public.track_post_event() RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.events (user_id, type, points, reference_id, metadata)
  VALUES (NEW.author_id, 'post', 10, NEW.id, jsonb_build_object('post_id', NEW.id))
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3.2 COMMENT (reference_id = NEW.id + validação de tamanho)
CREATE OR REPLACE FUNCTION public.track_comment_event() RETURNS TRIGGER AS $$
BEGIN
  IF length(trim(NEW.body)) >= 10 THEN
    INSERT INTO public.events (user_id, type, points, reference_id, metadata)
    VALUES (NEW.author_id, 'comment', 5, NEW.id, jsonb_build_object('comment_id', NEW.id, 'post_id', NEW.post_id))
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3.3 LIKE (reference_id = NEW.id + limite diário 50 pts)
CREATE OR REPLACE FUNCTION public.track_like_event() 
RETURNS TRIGGER AS $$
DECLARE
  post_author_id uuid;
  daily_like_points integer;
BEGIN
  SELECT author_id INTO post_author_id FROM public.posts WHERE id = NEW.post_id;
  
  IF post_author_id IS NOT NULL THEN
    SELECT COALESCE(sum(points), 0) INTO daily_like_points 
    FROM public.events 
    WHERE user_id = post_author_id 
      AND type = 'like' 
      AND created_at > (now() - interval '24 hours');

    IF daily_like_points < 50 THEN
      INSERT INTO public.events (user_id, type, points, reference_id, metadata)
      VALUES (post_author_id, 'like', 1, NEW.id, jsonb_build_object('post_id', NEW.post_id, 'liker_id', NEW.user_id))
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3.4 LESSON (reference_id = lesson_id)
CREATE OR REPLACE FUNCTION public.track_lesson_event() 
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.completed = true THEN
    INSERT INTO public.events (user_id, type, points, reference_id, metadata)
    VALUES (NEW.user_id, 'lesson', 15, NEW.lesson_id, jsonb_build_object('lesson_id', NEW.lesson_id))
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3.5 COURSE (Implementação Real de Conclusão)
-- Dispara 100 pontos quando TODAS as aulas de um curso estão marcadas como completed=true
CREATE OR REPLACE FUNCTION public.check_course_completion_event() 
RETURNS TRIGGER AS $$
DECLARE
  v_course_id uuid;
  v_total_lessons bigint;
  v_completed_lessons bigint;
BEGIN
  -- Encontrar o curso desta aula
  SELECT module_id INTO v_course_id FROM public.lessons WHERE id = NEW.lesson_id;
  
  IF v_course_id IS NOT NULL AND NEW.completed = true THEN
    -- Contar total de aulas do módulo/curso (simplificado para module_id aqui)
    SELECT count(*) INTO v_total_lessons FROM public.lessons WHERE module_id = v_course_id;
    
    -- Contar aulas completadas pelo usuário neste curso
    SELECT count(*) INTO v_completed_lessons 
    FROM public.user_progress up
    JOIN public.lessons l ON l.id = up.lesson_id
    WHERE up.user_id = NEW.user_id 
      AND l.module_id = v_course_id 
      AND up.completed = true;

    -- Se completou todas
    IF v_total_lessons > 0 AND v_total_lessons = v_completed_lessons THEN
      INSERT INTO public.events (user_id, type, points, reference_id, metadata)
      VALUES (NEW.user_id, 'course_complete', 100, v_course_id, jsonb_build_object('course_id', v_course_id))
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Garantir que o trigger de curso também rode no progress
-- (Remover o anterior se existir ou apenas adicionar este novo logico)
DROP TRIGGER IF EXISTS tr_on_course_completed ON public.user_progress;
CREATE TRIGGER tr_on_course_completed 
  AFTER INSERT OR UPDATE ON public.user_progress 
  FOR EACH ROW EXECUTE FUNCTION public.check_course_completion_event();
