-- SQL script to clean mock users from the database.
-- Run this script in the Supabase SQL Editor for your DEV database.

-- This deletes from auth.users, which automatically cascades to:
-- - public.profiles (due to foreign key constraint with ON DELETE CASCADE)
-- - public.posts (due to foreign key constraint with ON DELETE CASCADE)
-- - public.comments (due to foreign key constraint with ON DELETE CASCADE)
-- - public.events (due to foreign key constraint with ON DELETE CASCADE)
-- - public.user_stats (due to foreign key constraint with ON DELETE CASCADE)

BEGIN;

DELETE FROM auth.users 
WHERE email LIKE 'membro%@comunidade.com' 
   OR email LIKE 'membro%@staging.com' 
   OR email LIKE '%@seed.com' 
   OR email LIKE '%@example.com';

COMMIT;
