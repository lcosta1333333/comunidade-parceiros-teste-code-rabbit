const { createClient } = require('@supabase/supabase-js');

// Configuração simplificada para extração de IDs
const supabaseUrl = 'https://pcqnmwziazcqbqkagasw.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjcW5td3ppYXpjcWJxa2FnYXN3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQzNjAwNDUsImV4cCI6MjA4OTkzNjA0NX0.qm3TnoMMxN6PwOsagiLc_JfG1AADAyuRKZ9oCMxTcO8';

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  try {
    const { data: profiles } = await supabase.from('profiles').select('id').limit(15);
    const { data: posts } = await supabase.from('posts').select('id, author_id').limit(1);
    
    console.log('---DATA_START---');
    console.log(JSON.stringify({ profiles, posts }));
    console.log('---DATA_END---');
  } catch (err) {
    console.error('FAIL:', err);
  }
}

main();
