import { createClient } from '@supabase/supabase-js';

// 🛡️ ANTI-LOCK POLYFILL: Impede que o Supabase use navigator.locks,
// causa raiz do "Lock stolen" e loadings infinitos em múltiplas abas.
if (typeof window !== 'undefined' && navigator.locks) {
  // @ts-ignore
  delete (navigator as any).locks;
  console.log("Supabase Client: navigator.locks disabled for stability.");
}

// Fallback to empty strings during build-time prerendering (env vars are
// only available at runtime on Vercel). The client won't be functional
// during SSG, but all pages are behind auth and redirect anyway.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key';

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    db: {
      schema: process.env.NEXT_PUBLIC_SUPABASE_SCHEMA || 'public'
    }
  }
);
