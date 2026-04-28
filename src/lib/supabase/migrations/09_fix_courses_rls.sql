-- src/lib/supabase/migrations/09_fix_courses_rls.sql
-- Fix RLS for courses table to allow admin operations from the frontend

-- 1. Ensure RLS is enabled
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

-- 2. Allow authenticated users to insert courses
-- This fixes the "new row violates row-level security policy" error
DROP POLICY IF EXISTS "Allow authenticated users to insert courses" ON public.courses;
CREATE POLICY "Allow authenticated users to insert courses" 
ON public.courses 
FOR INSERT 
TO authenticated 
WITH CHECK (true);

-- 3. Allow authenticated users to view all courses (including drafts)
-- This ensures the admin list shows what was just created
DROP POLICY IF EXISTS "Allow authenticated users to see all courses" ON public.courses;
CREATE POLICY "Allow authenticated users to see all courses"
ON public.courses
FOR SELECT
TO authenticated
USING (true);

-- 4. Allow authenticated users to update/delete (for future use)
DROP POLICY IF EXISTS "Allow authenticated users to update courses" ON public.courses;
CREATE POLICY "Allow authenticated users to update courses"
ON public.courses
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated users to delete courses" ON public.courses;
CREATE POLICY "Allow authenticated users to delete courses"
ON public.courses
FOR DELETE
TO authenticated
USING (true);
