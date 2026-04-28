const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './.env.local' });
const crypto = require('crypto');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function testInsert() {
  const id = crypto.randomUUID();
  console.log('Testing insert with fake column');
  const { data, error } = await supabase.from('courses').insert({
    id,
    title: 'Test Course',
    fake_column_xyz: 'test'
  }).select().single();
  
  console.log('Error:', error);
}

testInsert();
