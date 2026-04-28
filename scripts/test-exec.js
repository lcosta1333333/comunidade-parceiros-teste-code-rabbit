const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './.env.local' });
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);
async function test() {
  const { data, error } = await supabase.rpc('exec_sql', { sql: "SELECT 1;" });
  console.log('exec_sql:', error || 'success');
  const { data: d2, error: e2 } = await supabase.rpc('execute_sql', { query: "SELECT 1;" });
  console.log('execute_sql:', e2 || 'success');
}
test();