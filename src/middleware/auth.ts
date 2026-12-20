import { Request, Response, NextFunction } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';
import { eq, sql } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { profiles } from '../db/schema.ts';
import { AdminModule, canAccessAdminModule } from '../utils/validation.ts';

export interface ProfileRecord {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: string;
  isActive: boolean;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  profile?: ProfileRecord;
}

const OWNER_EMAIL = 'ecikvkkuppam@gmail.com';

async function getOrCreateProfile(decoded: DecodedIdToken): Promise<ProfileRecord> {
  const uid = decoded.uid;
  const rawEmail = (decoded.email || '').toLowerCase();
  const verifiedEmail = decoded.email_verified === true ? rawEmail : '';
  const displayName = decoded.name || (verifiedEmail || rawEmail).split('@')[0] || 'Church Staff';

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
    (!hasSuperAdmin && decoded.email_verified === true) ||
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

  const token = authHeader.split('Bearer ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Empty token' });
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    const profile = await getOrCreateProfile(decodedToken);
    if (!profile.isActive) {
      return res.status(403).json({ error: 'Account access has been deactivated.' });
    }
    req.profile = profile;
    next();
  } catch (error) {
    console.error('Authentication verification failed:', error);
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
