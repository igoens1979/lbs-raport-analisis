import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database.types';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  url && anonKey && !url.includes('YOUR_PROJECT_REF'),
);

export const isDemoMode =
  import.meta.env.VITE_DEMO_MODE === 'true' || !isSupabaseConfigured;

/** In demo mode this is a placeholder client; no network call is made. */
export const supabase = createClient<Database>(
  isSupabaseConfigured ? url : 'http://localhost:54321',
  isSupabaseConfigured ? anonKey : 'demo-anon-key',
  {
    auth: { persistSession: isSupabaseConfigured, autoRefreshToken: isSupabaseConfigured },
  },
);

export function requireSupabase() {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di file .env.',
    );
  }
  return supabase;
}
