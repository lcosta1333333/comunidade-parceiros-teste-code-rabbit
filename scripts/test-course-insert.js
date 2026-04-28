const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './.env.local' });
const crypto = require('crypto');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function testInsert() {
  const id = crypto.randomUUID();
  console.log('Testing course insert with ID:', id);
  const { data, error } = await supabase.from('courses').insert({
    id,
    title: 'Test Course with Thumbnail',
    description: 'A test course',
    thumbnail_url: 'https://example.com/thumb.jpg',
    is_published: false
  }).select().single();
  
  if (error) {
    console.error('Insert failed:', error);
  } else {
    console.log('Insert successful! Data:', data);
    // Clean up
    await supabase.from('courses').delete().eq('id', id);
  }
}

testInsert();
