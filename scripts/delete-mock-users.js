const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const MOCK_NAMES = [
  'Marcos Ribeiro',
  'Ana Clara',
  'Lucas Fernandes',
  'Juliana Mendes',
  'Thiago Silva'
];

async function main() {
  if (!supabaseUrl) {
    console.error('❌ NEXT_PUBLIC_SUPABASE_URL not defined in .env.local');
    process.exit(1);
  }

  if (!serviceRoleKey) {
    console.log('⚠️ SUPABASE_SERVICE_ROLE_KEY is not defined in .env.local.');
    console.log('Since RLS is enabled, you cannot delete users using the public anon key.');
    console.log('\n💡 TO RESOLVE THIS, EITHER:');
    console.log('1. Add SUPABASE_SERVICE_ROLE_KEY to your .env.local file and re-run this script.');
    console.log('2. OR execute the following query in your Supabase SQL Editor (Dashboard):');
    console.log(`
--------------------------------------------------
BEGIN;

DELETE FROM auth.users 
WHERE email LIKE 'membro%@comunidade.com' 
   OR email LIKE 'membro%@staging.com' 
   OR email LIKE '%@seed.com' 
   OR email LIKE '%@example.com';

COMMIT;
--------------------------------------------------
    `);
    process.exit(0);
  }

  console.log('⚡ Initializing Supabase client with Service Role Key...');
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false }
  });

  // Fetch all profiles from public.profiles
  console.log('🔍 Fetching profiles to identify mock users...');
  const { data: profiles, error: fetchError } = await supabase
    .from('profiles')
    .select('id, name');

  if (fetchError) {
    console.error('❌ Failed to fetch profiles:', fetchError.message);
    process.exit(1);
  }

  const idsToDelete = [];
  const namesToDelete = [];

  for (const p of profiles) {
    const isMembro = p.name.startsWith('Membro #') || p.name.startsWith('Membro Staging #');
    const isMockSeed = MOCK_NAMES.includes(p.name);
    
    if (isMembro || isMockSeed) {
      idsToDelete.push(p.id);
      namesToDelete.push(p.name);
    }
  }

  if (idsToDelete.length === 0) {
    console.log('✨ No mock users found in the profiles table.');
    process.exit(0);
  }

  console.log(`🗑️ Found ${idsToDelete.length} mock users to delete:`, namesToDelete.join(', '));
  console.log('Executing deletions...');

  let successCount = 0;
  for (const id of idsToDelete) {
    const { error } = await supabase.auth.admin.deleteUser(id);
    if (error) {
      console.error(`❌ Failed to delete user ID ${id}:`, error.message);
    } else {
      successCount++;
    }
  }

  console.log(`\n🎉 Successfully deleted ${successCount}/${idsToDelete.length} mock users!`);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
