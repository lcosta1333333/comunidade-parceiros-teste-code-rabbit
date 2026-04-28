import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function test() {
  console.log('--- Checking Database State ---');
  
  const { data: profiles, error: pError } = await supabase.from('profiles').select('id').limit(1);
  console.log('Profiles table exists:', !pError);
  if (pError) console.error('Profiles error:', pError.message);

  const { data: posts, error: poError } = await supabase.from('posts').select('id').limit(1);
  console.log('Posts table exists:', !poError);
  if (poError) console.error('Posts error:', poError.message);

  const { data: comments, error: cError } = await supabase.from('comments').select('id').limit(1);
  console.log('Comments table exists:', !cError);
  if (cError) console.error('Comments error:', cError.message);
}

test();
