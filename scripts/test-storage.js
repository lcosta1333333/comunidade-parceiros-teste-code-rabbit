const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

async function main() {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('❌ Supabase environment variables not defined in .env.local');
    process.exit(1);
  }

  console.log('⚡ Initializing Supabase client with public anon key (realtime disabled)...');
  // Pass option to prevent Realtime from initializing websocket unless needed
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
    realtime: {
      transport: {
        // mock transport or disable realtime initialization
      }
    }
  });

  console.log('🔍 Listing storage buckets...');
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();

  if (listError) {
    console.error('❌ Failed to list buckets:', listError.message);
  } else {
    console.log('✅ Found buckets:', buckets);
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
