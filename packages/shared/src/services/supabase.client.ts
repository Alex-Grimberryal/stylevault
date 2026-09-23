import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Usaremos AsyncStorage en mobile y localStorage en web
let customStorage: any = null;

export const setSupabaseStorage = (storageImpl: any) => {
  customStorage = storageImpl;
};

// Singleton instance
let supabaseInstance: SupabaseClient | null = null;

const fallbackUrl = 'https://placeholder.supabase.co';
const fallbackKey = 'public-anon-key';

const isPlaceholder = (value: string) =>
  !value || value.includes('placeholder') || value.includes('VITE_');

const toHttpUrl = (value: string) => {
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return value;
    }
  } catch {
    // ignore invalid env placeholders so the UI can still boot
  }
  return fallbackUrl;
};

export const getSupabaseClient = (supabaseUrl: string, supabaseAnonKey: string) => {
  if (supabaseInstance) return supabaseInstance;

  if (isPlaceholder(supabaseUrl) || isPlaceholder(supabaseAnonKey)) {
    throw new Error(
      'Supabase no esta configurado. Define SUPABASE_URL y SUPABASE_ANON_KEY en los archivos de entorno.'
    );
  }

  supabaseInstance = createClient(toHttpUrl(supabaseUrl), supabaseAnonKey || fallbackKey, {
    auth: {
      storage: customStorage || (typeof window !== 'undefined' ? window.localStorage : undefined),
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  });

  return supabaseInstance;
};
