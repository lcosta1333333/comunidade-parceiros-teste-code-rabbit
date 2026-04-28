-- 08_ranking_rls_and_fix.sql
-- 1. Fix Foreign Key for PostgREST Joins (Critical for 400 error)
-- Linking user_stats directly to profiles allows Supabase to join them in a single query.
ALTER TABLE public.user_stats 
DROP CONSTRAINT IF EXISTS user_stats_user_id_fkey,
ADD CONSTRAINT user_stats_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- 2. Add RLS Policies for Ranking (Enable Public/Auth Read)
-- Without these policies, the ranking table returns empty results for the client.
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    -- user_stats: Allow everyone to read the leaderboard
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'user_stats' AND policyname = 'Allow public read access'
    ) THEN
        CREATE POLICY "Allow public read access" ON public.user_stats FOR SELECT USING (true);
    END IF;

    -- events: Allow everyone to read (useful for audit/verification)
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'events' AND policyname = 'Allow public read access'
    ) THEN
        CREATE POLICY "Allow public read access" ON public.events FOR SELECT USING (true);
    END IF;

    -- likes: Allow everyone to read
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'likes' AND policyname = 'Allow public read access'
    ) THEN
        CREATE POLICY "Allow public read access" ON public.likes FOR SELECT USING (true);
    END IF;
END $$;

-- 3. Force Sync Stats (Just in case)
UPDATE public.user_stats us
SET 
  total_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id),
  weekly_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id AND created_at > (now() - interval '7 days')),
  monthly_points = (SELECT COALESCE(sum(points), 0) FROM public.events WHERE user_id = us.user_id AND created_at > (now() - interval '30 days')),
  last_updated = now();
