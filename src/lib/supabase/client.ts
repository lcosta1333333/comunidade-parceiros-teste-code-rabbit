import { createClient } from '@supabase/supabase-js';

// 🛡️ ANTI-LOCK POLYFILL: Impede que o Supabase use navigator.locks,
// causa raiz do "Lock stolen" e loadings infinitos em múltiplas abas.
if (typeof window !== 'undefined' && navigator.locks) {
  // @ts-ignore
  delete (navigator as any).locks;
  console.log("Supabase Client: navigator.locks disabled for stability.");
}

// Fallback to real Supabase instance during build-time prerendering (env vars are
// only available at runtime on Vercel). The client won't be functional
// during SSG, but all pages are behind auth and redirect anyway.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://pcqnmwziazcqbqkagasw.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjcW5td3ppYXpjcWJxa2FnYXN3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MDMwNDAwMDAsImV4cCI6MTkwMzA2MDAwMH0.zI3Ck_1ZjXj5p1xX5v5Xj5Xj5Xj5Xj5Xj5Xj5Xj5Xj';

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    db: {
      schema: process.env.NEXT_PUBLIC_SUPABASE_SCHEMA || 'public'
    }
  }
);
