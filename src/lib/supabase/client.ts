import { createClient } from '@supabase/supabase-js';

// 🛡️ ANTI-LOCK POLYFILL: Impede que o Supabase use navigator.locks,
// causa raiz do "Lock stolen" e loadings infinitos em múltiplas abas.
if (typeof window !== 'undefined' && navigator.locks) {
  // @ts-ignore
  delete (navigator as any).locks;
  console.log("Supabase Client: navigator.locks disabled for stability.");
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

let supabase: any = null;

// Only create client if we have valid environment variables
if (supabaseUrl && supabaseAnonKey) {
  supabase = createClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      db: {
        schema: process.env.NEXT_PUBLIC_SUPABASE_SCHEMA || 'public'
      }
    }
  );
} else {
  // Placeholder client for build-time - won't be used at runtime
  supabase = {
    from: () => ({ select: () => Promise.resolve({ data: null, error: null }) }),
    auth: { getUser: () => Promise.resolve({ data: { user: null }, error: null }) },
  };
}

export { supabase };
