const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function checkSeed() {
  console.log('--- Checking for Seed Data ---');
  
  const { data: profiles, error: pError } = await supabase.from('profiles').select('name').ilike('name', '%Marcos Ribeiro%');
  if (profiles && profiles.length > 0) {
    console.log('✅ Seed profiles found!', profiles.map(p => p.name));
  } else {
    console.log('❌ No seed profiles found.');
  }

  const { data: posts, error: poError } = await supabase.from('posts').select('title').limit(5);
  if (posts && posts.length > 0) {
    console.log('✅ Posts found:', posts.map(p => p.title));
  } else {
    console.log('❌ No posts found.');
  }
}

checkSeed();
