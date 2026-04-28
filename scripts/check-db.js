require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
  console.log("Checking database...");

  // Check user_stats directly
  const { data: stats, error: e1 } = await supabase
    .from('user_stats')
    .select('user_id, total_points');

  if (e1) console.error("Error fetching user_stats:", e1);
  else console.log("User stats found:", stats?.length || 0);

  // Check if join works now
  const { data: join, error: e2 } = await supabase
    .from('user_stats')
    .select('user_id, total_points, profiles:user_id(name)')
    .limit(1);

  if (e2) console.error("Join still failing:", e2.message);
  else console.log("Join test successful!");
}

check();
