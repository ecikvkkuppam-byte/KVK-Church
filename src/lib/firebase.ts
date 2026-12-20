import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
export const firestoreDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function testConnection() {
  try {
    await getDocFromServer(doc(firestoreDb, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface MemberProfileDoc {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  preferredLang: 'ta' | 'en';
  role: 'member' | 'admin';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MemberBookmarkDoc {
  id: string;
  uid: string;
  targetType: 'sermon' | 'devotional' | 'event';
  targetId: string;
  title: string;
  subtitle?: string;
  url: string;
  createdAt?: Timestamp;
}

export interface MemberNoteDoc {
  id: string;
  uid: string;
  title: string;
  bibleReference?: string;
  content: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StudioCreationDoc {
  id: string;
  uid: string;
  kind: 'image_generate' | 'image_edit' | 'video_animate' | 'maps_grounding';
  prompt: string;
  model: string;
  aspectRatio?: string;
  createdAt?: Timestamp;
}

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `item_${Date.now()}`;
}

export async function ensureMemberProfile(
  user: User,
  preferredLang: 'ta' | 'en' = 'ta'
): Promise<MemberProfileDoc | null> {
  if (!user.email || !user.emailVerified) return null;
  const path = `users/${user.uid}`;
  const ref = doc(firestoreDb, 'users', user.uid);

  try {
    const snap = await getDoc(ref);
    const safeDisplayName = (user.displayName || user.email.split('@')[0] || 'Member').slice(0, 120);
    const safePhoto = user.photoURL ? user.photoURL.slice(0, 500) : undefined;

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        email: user.email.slice(0, 200),
        displayName: safeDisplayName,
        preferredLang,
        role: 'member',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safePhoto) payload.photoURL = safePhoto;
      await setDoc(ref, payload);
      return {
        uid: user.uid,
        email: user.email,
        displayName: safeDisplayName,
        photoURL: safePhoto,
        preferredLang,
        role: 'member',
      };
    }

    const existing = snap.data() as MemberProfileDoc;
    if (existing.preferredLang !== preferredLang || existing.displayName !== safeDisplayName) {
      const updatePayload: Record<string, unknown> = {
        displayName: safeDisplayName,
        preferredLang,
        updatedAt: serverTimestamp(),
      };
      if (safePhoto) updatePayload.photoURL = safePhoto;
      await updateDoc(ref, updatePayload);
    }
    return existing;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listBookmarks(uid: string): Promise<MemberBookmarkDoc[]> {
  const path = `users/${uid}/bookmarks`;
  try {
    const q = query(
      collection(firestoreDb, 'users', uid, 'bookmarks'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MemberBookmarkDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveBookmark(
  user: User,
  input: {
    targetType: 'sermon' | 'devotional' | 'event';
    targetId: string;
    title: string;
    subtitle?: string;
    url: string;
  }
): Promise<string> {
  await ensureMemberProfile(user);
  const bookmarkId = sanitizeDocId(`${input.targetType}_${input.targetId}`);
  const path = `users/${user.uid}/bookmarks/${bookmarkId}`;
  try {
    const payload: Record<string, unknown> = {
      uid: user.uid,
      targetType: input.targetType,
      targetId: sanitizeDocId(input.targetId),
      title: input.title.trim().slice(0, 220) || 'Saved Item',
      url: input.url.trim().slice(0, 300),
      createdAt: serverTimestamp(),
    };
    if (input.subtitle?.trim()) {
      payload.subtitle = input.subtitle.trim().slice(0, 260);
    }
    await setDoc(doc(firestoreDb, 'users', user.uid, 'bookmarks', bookmarkId), payload);
    return bookmarkId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeBookmark(uid: string, bookmarkId: string): Promise<void> {
  const safeId = sanitizeDocId(bookmarkId);
  const path = `users/${uid}/bookmarks/${safeId}`;
  try {
    await deleteDoc(doc(firestoreDb, 'users', uid, 'bookmarks', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listReflectionNotes(uid: string): Promise<MemberNoteDoc[]> {
  const path = `users/${uid}/notes`;
  try {
    const q = query(
      collection(firestoreDb, 'users', uid, 'notes'),
      where('uid', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MemberNoteDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createReflectionNote(
  user: User,
  input: { title: string; bibleReference?: string; content: string }
): Promise<string> {
  await ensureMemberProfile(user);
  const noteId = sanitizeDocId(`note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `users/${user.uid}/notes/${noteId}`;
  try {
    const payload: Record<string, unknown> = {
      uid: user.uid,
      title: input.title.trim().slice(0, 180),
      content: input.content.trim().slice(0, 5000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.bibleReference?.trim()) {
      payload.bibleReference = input.bibleReference.trim().slice(0, 120);
    }
    await setDoc(doc(firestoreDb, 'users', user.uid, 'notes', noteId), payload);
    return noteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteReflectionNote(uid: string, noteId: string): Promise<void> {
  const safeId = sanitizeDocId(noteId);
  const path = `users/${uid}/notes/${safeId}`;
  try {
    await deleteDoc(doc(firestoreDb, 'users', uid, 'notes', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listStudioCreations(uid: string): Promise<StudioCreationDoc[]> {
  const path = `users/${uid}/studioCreations`;
  try {
    const q = query(
      collection(firestoreDb, 'users', uid, 'studioCreations'),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudioCreationDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function logStudioCreation(
  user: User,
  input: {
    kind: 'image_generate' | 'image_edit' | 'video_animate' | 'maps_grounding';
    prompt: string;
    model: string;
    aspectRatio?: string;
  }
): Promise<string> {
  await ensureMemberProfile(user);
  const creationId = sanitizeDocId(`studio_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `users/${user.uid}/studioCreations/${creationId}`;
  try {
    const payload: Record<string, unknown> = {
      uid: user.uid,
      kind: input.kind,
      prompt: input.prompt.trim().slice(0, 1000) || 'Creative Studio prompt',
      model: input.model.trim().slice(0, 100),
      createdAt: serverTimestamp(),
    };
    if (input.aspectRatio?.trim()) {
      payload.aspectRatio = input.aspectRatio.trim().slice(0, 20);
    }
    await setDoc(doc(firestoreDb, 'users', user.uid, 'studioCreations', creationId), payload);
    return creationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteStudioCreation(uid: string, creationId: string): Promise<void> {
  const safeId = sanitizeDocId(creationId);
  const path = `users/${uid}/studioCreations/${safeId}`;
  try {
    await deleteDoc(doc(firestoreDb, 'users', uid, 'studioCreations', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
