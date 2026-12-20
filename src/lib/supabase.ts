import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import supabaseConfig from '../../supabase-config.json';

export type { User as SupabaseUser };

function resolveSupabaseUrl(candidate: string | undefined, fallback: string): string {
  const trimmed = candidate?.trim();
  if (trimmed) {
    try {
      const parsed = new URL(trimmed);
      if (
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        parsed.hostname.includes('.')
      ) {
        return trimmed.replace(/\/+$/, '');
      }
    } catch {
      // Ignore malformed env var and fall back to public config
    }
  }
  return fallback.trim().replace(/\/+$/, '');
}

function resolveSupabasePublicKey(candidate: string | undefined, fallback: string): string {
  const trimmed = candidate?.trim();
  if (
    trimmed &&
    !trimmed.startsWith('sb_secret_') &&
    (trimmed.startsWith('sb_publishable_') ||
      (trimmed.startsWith('eyJ') && trimmed.split('.').length === 3))
  ) {
    return trimmed;
  }
  return fallback.trim();
}

export const supabaseUrl = resolveSupabaseUrl(
  import.meta.env.VITE_SUPABASE_URL as string | undefined,
  supabaseConfig.url
);
export const supabaseAnonKey = resolveSupabasePublicKey(
  import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
  supabaseConfig.publishableKey
);

function buildBrowserSupabaseClient(url: string, key: string): SupabaseClient | null {
  if (!url || !key) return null;
  try {
    return createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
    return null;
  }
}

export const supabase: SupabaseClient | null = buildBrowserSupabaseClient(
  supabaseUrl,
  supabaseAnonKey
);

export const isSupabaseConfigured = Boolean(supabase);

export interface MemberBookmarkRecord {
  id: string;
  userUid: string;
  targetType: 'sermon' | 'devotional' | 'event';
  targetId: string;
  title: string;
  subtitle?: string | null;
  url: string;
  createdAt?: string;
}

export interface MemberNoteRecord {
  id: string;
  userUid: string;
  title: string;
  bibleReference?: string | null;
  content: string;
  createdAt?: string;
  updatedAt?: string;
}
