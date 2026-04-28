const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './.env.local' });
const crypto = require('crypto');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function testInsert() {
  const id = crypto.randomUUID();
  console.log('Testing insert with ID:', id);
  const { error } = await supabase.from('profiles').insert({
    id,
    name: 'Test Seed User'
  });
  
  if (error) {
    console.error('Insert failed:', error.message);
  } else {
    console.log('Insert successful!');
    // Clean up
    await supabase.from('profiles').delete().eq('id', id);
  }
}

testInsert();
