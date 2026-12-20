# Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: All unmatched Firestore paths are denied by default (`match /{document=**} { allow read, write: if false; }`).
2. **PII Isolation**: `/users/{userId}` contains PII (`email`, `displayName`). Only the verified document owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`) may `get` it. Blanket `allow list` on `/users` is denied for regular members and only permitted to verified admins.
3. **No Self-Assigned Privilege Escalation**: On `/users/{userId}` create, `role` MUST equal `'member'`. On update, `role`, `uid`, `email`, and `createdAt` are strictly immutable for non-admins.
4. **Master Gate Sync**: Every subcollection document under `/users/{userId}` (`bookmarks`, `notes`, `studioCreations`) verifies `exists(/databases/$(database)/documents/users/$(userId))`, `request.auth.uid == userId`, `incoming().uid == request.auth.uid`, and verified email (`request.auth.token.email_verified == true`).
5. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps MUST equal `request.time` (serverTimestamp).
6. **Size & Type Hardening**: All document IDs (`userId`, `bookmarkId`, `noteId`, `creationId`) match `^[a-zA-Z0-9_-]+$` (`<= 128` chars), and every string enforces explicit `.size()` caps to prevent Denial-of-Wallet attacks.

## 2. The "Dirty Dozen" Attack Payloads (All Expected: PERMISSION_DENIED)
1. **Unauthenticated read on `/users/uid1`**: `auth = null` -> DENIED.
2. **Cross-user PII read (`uid2` reading `/users/uid1`)**: `auth.uid = 'uid2'` -> DENIED.
3. **Unverified email write to `/users/uid1`**: `email_verified = false` -> DENIED.
4. **Privilege escalation on create (`/users/uid1` with `role: 'admin'`)**: `role != 'member'` -> DENIED.
5. **Role tampering on update (`/users/uid1` changing `role` to `'admin'`)**: `affectedKeys()` rejects `'role'` -> DENIED.
6. **Shadow ghost field (`isVerified: true`) on `/users/uid1/notes/n1`**: `keys().hasOnly(...)` rejects ghost keys -> DENIED.
7. **Admin email spoofing with `email_verified: false`**: `ecikvkkuppam@gmail.com` with unverified token -> DENIED.
8. **Client-forged `createdAt` timestamp on bookmark**: `createdAt != request.time` -> DENIED.
9. **ID poisoning (`../evil` or 500-char ID)** on `/users/{uid}/notes/{noteId}`: `isValidId()` rejects -> DENIED.
10. **Oversized reflection note (`content` > 5000 chars)**: size guard rejects -> DENIED.
11. **Identity spoofing inside note (`uid: 'victim'` under `/users/attacker/notes/n1`)**: `incoming().uid == request.auth.uid` rejects -> DENIED.
12. **Blanket `list` query on `/users` by non-admin**: `allow list: if isAdmin()` rejects -> DENIED.
