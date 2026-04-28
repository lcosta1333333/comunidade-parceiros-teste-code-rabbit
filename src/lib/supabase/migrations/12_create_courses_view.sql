-- ==========================================
-- 12_create_courses_view.sql
-- ==========================================

-- Cria uma View para listar cursos com a contagem exata de aulas (resolve problema de N+1 queries)
CREATE OR REPLACE VIEW vw_courses_with_lesson_count AS
SELECT 
  c.id,
  c.title,
  c.description,
  c.is_published,
  c.created_at,
  COALESCE(
    (
      SELECT COUNT(l.id)
      FROM lessons l
      JOIN modules m ON m.id = l.module_id
      WHERE m.course_id = c.id
    ), 0
  )::INT as total_lessons
FROM courses c;
