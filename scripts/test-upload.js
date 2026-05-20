const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

async function main() {
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
    realtime: { transport: {} }
  });

  const bucketName = 'feed_posts';
  const dummyFile = Buffer.from('hello world');
  const fileName = 'test-anon-file.txt';

  console.log(`Trying to upload to bucket '${bucketName}'...`);
  const { data, error } = await supabase.storage
    .from(bucketName)
    .upload(fileName, dummyFile, {
      contentType: 'text/plain',
      upsert: true
    });

  if (error) {
    console.error('❌ Upload error:', error);
  } else {
    console.log('✅ Upload success!', data);
  }
}

main().catch(console.error);
