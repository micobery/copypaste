# Security Specification — Hamnevis

## 1. Data Invariants
1. **No PII in shared documents**: Neither `/rooms/{roomId}` nor `/rooms/{roomId}/entries/{entryId}` stores email addresses, phone numbers, or addresses. Only `authorId` (Firebase UID) and a short `authorName` display label (1–60 chars).
2. **Verified Identity**: All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Append-Only Log**: Entries under `/rooms/{roomId}/entries/{entryId}` cannot be updated once written (`allow update: if false`). Only the entry author or parent room owner can delete an entry.
4. **Master Gate Relational Sync**: Reading, listing, or creating log entries requires the parent room `/rooms/{roomId}` to exist and either have `isOpen == true` or `ownerId == request.auth.uid`.
5. **No Blanket Listing of Rooms**: Global listing of `/rooms` is denied (`allow list: if false`). Users access rooms directly by code (`get`) or list only their own `/users/{userId}/savedRooms`.
6. **Strict Server Timestamps**: `createdAt`, `updatedAt`, `topBoxUpdatedAt`, and `bottomBoxUpdatedAt` must equal `request.time`.
7. **Strict Key & Size Enforcement**: Every create/update validates exact allowed keys (`hasAll` + `hasOnly` / `affectedKeys().hasOnly`) and enforces string lengths (`roomId <= 64`, `title <= 80`, `authorName <= 60`, `text <= 5000`).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write** to `/rooms/general` or `/rooms/general/entries/e1`.
2. **Unverified email spoof**: `request.auth.token.email_verified == false` attempting to create a room or entry.
3. **Shadow field on room creation**: `/rooms/r1` payload containing extra key `isAdmin: true`.
4. **Shadow field on entry creation**: `/rooms/r1/entries/e1` payload containing extra key `verified: true`.
5. **Author UID spoofing**: creating an entry with `authorId: "someone-else"` when signed in as `"user-a"`.
6. **Client-forged timestamp**: creating an entry with `createdAt` set to a past date instead of `request.time`.
7. **Oversized text payload (Denial of Wallet)**: creating an entry with `text` length 5001+.
8. **Oversized / invalid room ID poisoning**: creating `/rooms/invalid room id with spaces` or 100-char ID.
9. **Immutable log tampering**: calling `update` on `/rooms/r1/entries/e1` to rewrite a logged message.
10. **Blanket room scraping**: running a `list` query on `/rooms`.
11. **Non-owner room rename**: non-owner attempting to update `title` or `isOpen` on `/rooms/r1`.
12. **Entry count manipulation**: updating `/rooms/r1` with `entryCount: existing().entryCount + 99` or skipping `updatedAt == request.time`.

## 3. Verification Note
The local environment does not run a live Firestore emulator binary, so rules are verified via static ESLint security analysis (`@firebase/eslint-plugin-security-rules`) and `firestore.rules` red-team review.
