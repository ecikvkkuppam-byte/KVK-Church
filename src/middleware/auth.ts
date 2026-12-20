import fs from 'node:fs';
import path from 'node:path';
import { Request, Response, NextFunction } from 'express';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { eq, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { profiles } from '../db/schema.ts';
import { AdminModule, canAccessAdminModule } from '../utils/validation.ts';

function readPublicSupabaseConfig(): { url: string; publishableKey: string } {
  const candidates = [
    path.resolve(process.cwd(), 'supabase-config.json'),
    path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../supabase-config.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
          url?: string;
          publishableKey?: string;
        };
        return {
          url: typeof parsed.url === 'string' ? parsed.url : '',
          publishableKey:
            typeof parsed.publishableKey === 'string' ? parsed.publishableKey : '',
        };
      }
    } catch {
      // Ignore unreadable file and try next candidate
    }
  }
  return { url: '', publishableKey: '' };
}

const supabaseConfig = readPublicSupabaseConfig();

export interface VerifiedAuthUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
}

export interface ProfileRecord {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: string;
  isActive: boolean;
}

export interface AuthRequest extends Request {
  user?: VerifiedAuthUser;
  profile?: ProfileRecord;
}

const OWNER_EMAIL = 'ecikvkkuppam@gmail.com';

let cachedSupabase: SupabaseClient | null = null;

function resolveServerSupabaseUrl(candidates: Array<string | undefined>, fallback: string): string {
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        parsed.hostname.includes('.')
      ) {
        return trimmed.replace(/\/+$/, '');
      }
    } catch {
      // Ignore malformed env var and continue checking fallbacks
    }
  }
  return fallback.trim().replace(/\/+$/, '');
}

function resolveServerSupabaseKey(candidates: Array<string | undefined>, fallback: string): string {
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (
      trimmed &&
      !trimmed.startsWith('sb_secret_') &&
      (trimmed.startsWith('sb_publishable_') ||
        (trimmed.startsWith('eyJ') && trimmed.split('.').length === 3))
    ) {
      return trimmed;
    }
  }
  return fallback.trim();
}

function getServerSupabaseClient(): SupabaseClient | null {
  const url = resolveServerSupabaseUrl(
    [process.env.SUPABASE_URL, process.env.VITE_SUPABASE_URL],
    supabaseConfig.url || ''
  );
  const key = resolveServerSupabaseKey(
    [process.env.SUPABASE_ANON_KEY, process.env.VITE_SUPABASE_ANON_KEY],
    supabaseConfig.publishableKey || ''
  );
  if (!url || !key) return null;
  if (!cachedSupabase) {
    try {
      cachedSupabase = createClient(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });
    } catch (err) {
      console.error('Failed to initialize server Supabase client:', err);
      return null;
    }
  }
  return cachedSupabase;
}

async function getOrCreateProfile(verifiedUser: VerifiedAuthUser): Promise<ProfileRecord> {
  const uid = verifiedUser.uid;
  const rawEmail = (verifiedUser.email || '').toLowerCase();
  const verifiedEmail = verifiedUser.emailVerified ? rawEmail : '';
  const displayName =
    verifiedUser.name || (verifiedEmail || rawEmail).split('@')[0] || 'Church Member';

  const existing = await db
    .select()
    .from(profiles)
    .where(eq(profiles.uid, uid))
    .limit(1);

  if (existing.length > 0) {
    const current = existing[0];
    if (verifiedEmail && current.email !== verifiedEmail) {
      const updated = await db
        .update(profiles)
        .set({ email: verifiedEmail, updatedAt: new Date() })
        .where(eq(profiles.id, current.id))
        .returning();
      return updated[0];
    }
    return current;
  }

  // Bootstrap initial super_admin strictly server-side only when email is verified
  const adminCountRes = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(profiles)
    .where(eq(profiles.role, 'super_admin'));
  const hasSuperAdmin = (adminCountRes[0]?.count ?? 0) > 0;
  const assignedRole =
    (!hasSuperAdmin && verifiedUser.emailVerified) ||
    (verifiedEmail && verifiedEmail === OWNER_EMAIL)
      ? 'super_admin'
      : 'viewer';

  const safeEmail = verifiedEmail || rawEmail || `${uid}@church.local`;

  const inserted = await db
    .insert(profiles)
    .values({
      uid,
      email: safeEmail,
      displayName,
      role: assignedRole,
      isActive: true,
    })
    .onConflictDoUpdate({
      target: profiles.uid,
      set: {
        email: safeEmail,
        updatedAt: new Date(),
      },
    })
    .returning();

  return inserted[0];
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Empty token' });
  }

  const supabase = getServerSupabaseClient();
  if (!supabase) {
    return res.status(503).json({
      error:
        'Supabase Auth is not configured on the server. Set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.',
    });
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
    }

    const supaUser = data.user;
    const meta = (supaUser.user_metadata || {}) as Record<string, unknown>;
    const metaName =
      typeof meta.full_name === 'string' && meta.full_name.trim()
        ? meta.full_name.trim().slice(0, 120)
        : typeof meta.name === 'string' && meta.name.trim()
          ? meta.name.trim().slice(0, 120)
          : null;

    const verifiedUser: VerifiedAuthUser = {
      uid: supaUser.id,
      email: supaUser.email || null,
      emailVerified: Boolean(supaUser.email_confirmed_at),
      name: metaName,
    };

    req.user = verifiedUser;
    const profile = await getOrCreateProfile(verifiedUser);
    if (!profile.isActive) {
      return res.status(403).json({ error: 'Account access has been deactivated.' });
    }
    req.profile = profile;
    next();
  } catch (error) {
    console.error('Supabase authentication verification failed:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
  }
};

export const requireModulePermission = (module: AdminModule) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.profile) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!canAccessAdminModule(req.profile.role, module)) {
      return res.status(403).json({
        error: `Forbidden: Your role (${req.profile.role}) does not have permission for ${module}.`,
      });
    }
    next();
  };
};
