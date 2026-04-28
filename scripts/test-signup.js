const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './.env.local' });
const crypto = require('crypto');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function testSignUp() {
  const email = `test_seed_${crypto.randomBytes(4).toString('hex')}@example.com`;
  const password = 'Password123!';
  
  console.log('Testing signUp with email:', email);
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        name: 'Seed Test User'
      }
    }
  });
  
  if (error) {
    console.error('SignUp failed:', error.message);
  } else {
    console.log('SignUp initiated!', data.user?.id);
    if (data.session) {
      console.log('Email confirmation is DISABLED (Auto-login successful)');
    } else {
      console.log('Email confirmation is ENABLED (Pending confirmation)');
    }
  }
}

testSignUp();
