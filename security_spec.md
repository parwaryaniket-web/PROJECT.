# Security Specification — Keepsake Firestore Database

## 1. Data Invariants
1. **Owner-Only Mutations**: Only the verified creators (`parwaryaniket@gmail.com` or `bansalc230@gmail.com`, `email_verified == true`, or matching `ownerUid`) can create, update, or delete `/keepsakes/{keepsakeId}`, `/media/{mediaId}`, or `/chunks/{chunkIndex}`.
2. **Authenticated Read Access**: Reading `/keepsakes/{keepsakeId}`, `/media/{mediaId}`, or `/chunks/{chunkIndex}` requires a signed-in verified user (`isVerifiedUser()`), and non-owners can only read when `isPublished == true`. Collection-wide `list` on `/keepsakes` is disabled.
3. **Immutable Ownership & Timestamps**: `ownerUid` and `createdAt` cannot be modified after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.
4. **Master Gate Subcollections**: Every read/write on `/media/{mediaId}`, `/chunks/{chunkIndex}`, and `/visitors/{visitorId}` validates the parent `/keepsakes/{keepsakeId}` via `get(...)`, and chunk creation enforces parent media existence via `existsAfter(...)`.
5. **PII Isolation on Visitor Logs**: `/keepsakes/{keepsakeId}/visitors/{visitorId}` contains `email` and `displayName`, so `get` is restricted to the creator or `request.auth.uid == visitorId`, `list` is restricted strictly to the creator, and writes are locked to `visitorId == request.auth.uid` with token-verified `email`, monotonic `visitCount + 1`, and immutable `firstSeenAt`.

## 2. "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read / Create**: Anonymous visitor attempts `get` or `create` on `/keepsakes/shared`.
2. **Non-Owner Authenticated Create**: User `attacker@gmail.com` attempts `create` on `/keepsakes/shared` with `ownerUid: attackerUid`.
3. **Identity Spoofing**: Non-owner sets `ownerUid` to the real owner UID on `create`, or writes a `/visitors/{otherUid}` doc where `visitorId != request.auth.uid`.
4. **Unverified Email Bypass**: User with `email: 'parwaryaniket@gmail.com'` and `email_verified: false` attempts `update`.
5. **Friend Overwrite Attack**: Authenticated visitor attempts `update` on `coverPhoto` or `phases` of `/keepsakes/shared`.
6. **Shadow Ghost Field**: Owner attempts `create` or `update` injecting extra field `isAdmin: true`, or visitor injects `role: 'creator'` on `/visitors/{uid}`.
7. **Owner Reassignment**: Owner attempts `update` changing `ownerUid` to another UID.
8. **Backdated Timestamp**: Owner attempts `update` setting `updatedAt` to a client-chosen past timestamp, or visitor attempts to alter `firstSeenAt` or `lastSeenAt`.
9. **Oversized ID Poisoning**: Attempt to `get` or `create` with a 200-char or invalid-character `keepsakeId` (`../etc`).
10. **Denial-of-Wallet Chunk Bloat**: Owner attempts `create` on `/chunks/0` with `data.size() > 550000`.
11. **Orphaned Chunk Write**: Attempt to `create` `/keepsakes/shared/media/fakeId/chunks/0` without a parent `/media/fakeId` document.
12. **Visitor PII Scraping**: Non-owner authenticated user attempts `list` on `/keepsakes/shared/visitors` or `get` on another user's `/visitors/{otherUid}` document.
