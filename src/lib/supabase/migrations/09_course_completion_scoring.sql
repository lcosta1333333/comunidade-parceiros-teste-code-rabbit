-- 09_course_completion_scoring.sql
-- Refina o sistema de pontuação para garantir idempotência e adiciona bônus de curso completo

-- 1. Refinar track_lesson_event para ser idempotente
CREATE OR REPLACE FUNCTION public.track_lesson_event() 
RETURNS TRIGGER AS $$
BEGIN
  -- Só processa se estiver sendo marcado como concluído (pode ser INSERT ou UPDATE)
  -- E se o estado anterior não fosse concluído (no caso de UPDATE)
  IF (TG_OP = 'INSERT' AND NEW.completed = true) OR 
     (TG_OP = 'UPDATE' AND NEW.completed = true AND (OLD.completed IS NULL OR OLD.completed = false)) THEN
    
    -- Verifica se já ganhou pontos por essa aula específica (idempotência absoluta baseada em metadados)
    -- Isso protege contra disparos duplicados do mesmo trigger ou lógica de aplicação
    IF NOT EXISTS (
      SELECT 1 FROM public.events 
      WHERE user_id = NEW.user_id 
      AND type = 'lesson' 
      AND metadata->>'lesson_id' = NEW.lesson_id::text
    ) THEN
      INSERT INTO public.events (user_id, type, points, metadata)
      VALUES (NEW.user_id, 'lesson', 15, jsonb_build_object('lesson_id', NEW.lesson_id));
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Criar função para verificar conclusão de curso
CREATE OR REPLACE FUNCTION public.track_course_event() 
RETURNS TRIGGER AS $$
DECLARE
  v_course_id uuid;
  v_total_lessons integer;
  v_completed_lessons integer;
BEGIN
  -- Só processa se a aula foi concluída
  IF NEW.completed = false THEN
    RETURN NEW;
  END IF;

  -- 1. Descobre o course_id a partir da aula
  SELECT m.course_id INTO v_course_id 
  FROM public.lessons l
  JOIN public.modules m ON l.module_id = m.id
  WHERE l.id = NEW.lesson_id;

  IF v_course_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- 2. Conta total de aulas no curso
  SELECT count(*) INTO v_total_lessons
  FROM public.lessons l
  JOIN public.modules m ON l.module_id = m.id
  WHERE m.course_id = v_course_id;

  -- 3. Conta aulas concluídas pelo usuário no curso
  SELECT count(*) INTO v_completed_lessons
  FROM public.user_progress up
  JOIN public.lessons l ON up.lesson_id = l.id
  JOIN public.modules m ON l.module_id = m.id
  WHERE m.course_id = v_course_id 
    AND up.user_id = NEW.user_id 
    AND up.completed = true;

  -- 4. Se todas concluídas, ganha bônus de +100 pontos
  IF v_total_lessons > 0 AND v_total_lessons = v_completed_lessons THEN
    -- Idempotência: verifica se o curso já foi premiado para este usuário
    IF NOT EXISTS (
      SELECT 1 FROM public.events 
      WHERE user_id = NEW.user_id 
      AND type = 'course' 
      AND metadata->>'course_id' = v_course_id::text
    ) THEN
      INSERT INTO public.events (user_id, type, points, metadata)
      VALUES (NEW.user_id, 'course', 100, jsonb_build_object('course_id', v_course_id));
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Recriar os triggers
DROP TRIGGER IF EXISTS tr_on_lesson_completed ON public.user_progress;
CREATE TRIGGER tr_on_lesson_completed 
  AFTER INSERT OR UPDATE ON public.user_progress 
  FOR EACH ROW EXECUTE FUNCTION public.track_lesson_event();

DROP TRIGGER IF EXISTS tr_on_course_completed ON public.user_progress;
CREATE TRIGGER tr_on_course_completed 
  AFTER INSERT OR UPDATE ON public.user_progress 
  FOR EACH ROW EXECUTE FUNCTION public.track_course_event();
