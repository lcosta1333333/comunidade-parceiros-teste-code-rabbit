import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function test() {
  console.log('Testing Supabase connection...');
  console.log('URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);

  const { data, error } = await supabase.from('posts').select('id').limit(1);

  if (error) {
    console.error('Error fetching posts:', error);
    if (error.code === 'PGRST116') {
      console.log('Hint: Query returned 0 rows (single), but that might not be a 404.');
    }
  } else {
    console.log('Successfully connected to posts table. Found:', (data || []).length, 'rows');
  }
}

test();
