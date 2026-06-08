import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SCHEMA } from './config';

// 🛡️ ANTI-LOCK POLYFILL: Impede que o Supabase use navigator.locks,
// causa raiz do "Lock stolen" e loadings infinitos em múltiplas abas.
if (typeof window !== 'undefined' && navigator.locks) {
  // @ts-ignore
  delete (navigator as any).locks;
  console.log("Supabase Client: navigator.locks disabled for stability.");
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY;

export let supabase: any;

const isConfigured = supabaseUrl && supabaseAnonKey && supabaseUrl.startsWith('http');

if (isConfigured) {
  supabase = createClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      db: {
        schema: process.env.NEXT_PUBLIC_SUPABASE_SCHEMA || SUPABASE_SCHEMA
      }
    }
  );
  console.log('✅ Supabase initialized synchronously');
} else {
  console.warn('⚠️ Supabase not configured. Using placeholder client.');
  // Placeholder client for build-time/prerendering - won't be used at runtime if configured
  const emptyPromise = () => Promise.resolve({ data: null, error: null });
  supabase = {
    auth: {
      getSession: () => Promise.resolve({ data: { session: null }, error: null }),
      getUser: () => Promise.resolve({ data: { user: null }, error: null }),
      signOut: () => Promise.resolve({ error: null }),
      onAuthStateChange: () => ({
        data: {
          subscription: {
            unsubscribe: () => {}
          }
        }
      })
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          single: emptyPromise,
          order: emptyPromise
        }),
        order: emptyPromise,
        limit: emptyPromise
      }),
      insert: emptyPromise,
      update: emptyPromise,
      delete: emptyPromise
    }),
    rpc: emptyPromise
  };
}
