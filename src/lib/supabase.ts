import { createClient, SupabaseClient, User } from '@supabase/supabase-js';

export type { User as SupabaseUser };

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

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
