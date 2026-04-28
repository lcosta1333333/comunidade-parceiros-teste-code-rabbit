-- 18_recreate_courses_view_with_thumbnail.sql
-- Re-cria a view para incluir thumbnail_url

CREATE OR REPLACE VIEW vw_courses_with_lesson_count AS
SELECT 
  c.id,
  c.title,
  c.description,
  c.thumbnail_url,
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
