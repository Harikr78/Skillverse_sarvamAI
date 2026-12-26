# Skillverse 5.0 — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: Every user document `/users/{uid}` and every subcollection document `/users/{uid}/{sub}/{docId}` may be read, listed, created, updated, or deleted **only** by the authenticated owner (`request.auth != null && request.auth.uid == uid`).
2. **Email Verification Gate**: All writes require `request.auth.token.email_verified == true` (enforced natively by Google Sign-In).
3. **Immutable Ownership & Timestamps**: `uid` / `ownerId` and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **No Shadow Fields**: Every `create` verifies exact allowed keys (`hasAll` + `hasOnly`), and every `update` checks `affectedKeys().hasOnly(...)` together with the entity validation helper.
5. **Path Variable & Payload Size Bounds**: Every document ID matches `^[a-zA-Z0-9_\-]+$` and `<= 128` characters. Every string and list has explicit max bounds to prevent denial-of-wallet resource exhaustion. No base64 images are stored in Firestore documents.
6. **Parent Integrity**: Subcollection writes verify ownership via the bound `{uid}` wildcard (and `ownerId == uid`) with zero blanket reads.
7. **Default Deny**: Catch-all rule at the top of `match /databases/{database}/documents` denies all unmatched reads and writes.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Cross-user profile read**: User B attempts `GET /users/userA`.
2. **Cross-user subcollection list**: User B attempts `LIST /users/userA/simulationSessions`.
3. **Owner spoofing on create**: User A creates `/users/userA/notes/n1` with `ownerId: "userB"`.
4. **Shadow privilege injection**: User A creates `/users/userA` with extra field `isAdmin: true`.
5. **Unverified email write**: Token with `email_verified: false` writes `/users/userA/notes/n1`.
6. **Immutable `createdAt` tampering**: User A updates `/users/userA` changing `createdAt`.
7. **Client timestamp forgery**: User A creates `/users/userA/activities/a1` with a past client timestamp instead of `request.time`.
8. **ID poisoning**: User A creates `/users/userA/notes/bad id with spaces` or a 300-character document ID.
9. **Oversized string DoS**: User A writes `content` of 50,000 characters into `/users/userA/notes/n1`.
10. **Unbounded array DoS**: User A writes 200 items into `eventLog` of `/users/userA/simulationSessions/s1`.
11. **Invalid enum poisoning**: User A sets `labId: "hacked"` on `/users/userA/simulationSessions/s1`.
12. **Type poisoning on update**: User A updates `/users/userA` setting `dailyMinutes: "lots"` (string instead of number).
