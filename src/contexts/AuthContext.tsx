import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase, supabaseAnonKey, supabaseUrl } from '../lib/supabase.ts';

export interface StaffProfile {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: 'super_admin' | 'content_editor' | 'prayer_manager' | 'viewer';
  isActive: boolean;
}

interface AuthContextValue {
  user: User | null;
  profile: StaffProfile | null;
  loading: boolean;
  isConfigured: boolean;
  authError: string | null;
  signInWithGoogle: (redirectPath?: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const fetchProfile = useCallback(async (activeSession: Session | null) => {
    const token = activeSession?.access_token;
    if (!token) {
      setProfile(null);
      return;
    }
    try {
      const res = await fetch('/api/admin/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setAuthError(err.error || 'Unable to verify account session.');
        setProfile(null);
        return;
      }
      const data = await res.json();
      setProfile(data.profile || null);
      setAuthError(null);
    } catch {
      setAuthError('Network error verifying session.');
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    void supabase.auth.getSession().then(async ({ data, error }) => {
      if (!mounted) return;
      if (error) {
        setAuthError(error.message);
      }
      const nextSession = data.session || null;
      setSession(nextSession);
      setUser(nextSession?.user || null);
      await fetchProfile(nextSession);
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user || null);
      void fetchProfile(nextSession);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signInWithGoogle = async (redirectPath?: string) => {
    if (!supabase) {
      setAuthError('Supabase Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      return;
    }
    setAuthError(null);
    try {
      const settingsRes = await fetch(`${supabaseUrl}/auth/v1/settings`, {
        headers: { apikey: supabaseAnonKey },
      });
      if (settingsRes.ok) {
        const settings = (await settingsRes.json()) as { external?: { google?: boolean } };
        if (settings.external?.google === false) {
          setAuthError(
            'Google Sign-In is turned off in your Supabase project. Enable it under Supabase → Authentication → Providers → Google, or sign in with Email & Password above.'
          );
          return;
        }
      }
    } catch {
      // Proceed to OAuth redirect if settings preflight cannot be reached
    }
    const targetPath = redirectPath || window.location.pathname || '/admin';
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${targetPath}`,
      },
    });
    if (error) {
      setAuthError(error.message || 'Google sign-in via Supabase failed.');
    }
  };

  const signInWithEmail = async (email: string, password: string): Promise<boolean> => {
    if (!supabase) {
      setAuthError('Supabase Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      return false;
    }
    setAuthError(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setAuthError(error.message || 'Invalid email or password.');
      return false;
    }
    setSession(data.session);
    setUser(data.user);
    await fetchProfile(data.session);
    return true;
  };

  const signUpWithEmail = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; message?: string }> => {
    if (!supabase) {
      setAuthError('Supabase Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      return { ok: false };
    }
    setAuthError(null);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
      },
    });
    if (error) {
      setAuthError(error.message || 'Unable to create account.');
      return { ok: false };
    }
    if (data.session) {
      setSession(data.session);
      setUser(data.user);
      await fetchProfile(data.session);
      return { ok: true };
    }
    return {
      ok: true,
      message: 'Check your email to confirm your account, then sign in.',
    };
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setProfile(null);
    setAuthError(null);
  };

  const getIdToken = useCallback(async () => {
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) {
        return data.session.access_token;
      }
    }
    return session?.access_token || null;
  }, [session]);

  const refreshProfile = async () => {
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      await fetchProfile(data.session || null);
      return;
    }
    await fetchProfile(session);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isConfigured: isSupabaseConfigured,
        authError,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signOut,
        getIdToken,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
