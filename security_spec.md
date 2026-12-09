# ZENOVA Security Specification

## 1. Data Invariants
1. **Default-Deny Baseline:** Every unspecified Firestore path is denied (`allow read, write: if false;`).
2. **Admin-Only Developer Portfolio Mutations:** Only verified administrators (`isAdmin()`, requiring `request.auth.token.email_verified == true` for bootstrapped admin emails or membership in `/admins/{uid}`) may create, update, or delete `/developerProfile/{profileId}`, `/developerQualifications/{qualId}`, `/developerCertificates/{certId}`, `/developerExperiences/{expId}`, `/developerSkills/{skillId}`, and `/developerProjects/{projId}`.
3. **Portfolio Draft Isolation:** Public visitors can only read (`get` and `list`) portfolio items where `resource.data.visible == true`. Hidden items are only readable by `isAdmin()`.
4. **Strict User Data Isolation (PII & Private Workspace):** `/users/{userId}` and all subcollections (`conversations`, `messages`, `tasks`, `files`, `whatsappDrafts`) are strictly readable and writable only by the verified owner (`request.auth.uid == userId` and `request.auth.token.email_verified == true`), with `ownerId == request.auth.uid` enforced and immutable.
5. **Master Gate Relational Integrity:** Nested `/users/{userId}/conversations/{convId}/messages/{msgId}` checks `exists(/databases/$(database)/documents/users/$(userId)/conversations/$(convId))` and verifies ownership on the parent conversation.
6. **Temporal & Structural Integrity:** All `createdAt` / `updatedAt` timestamps must equal `request.time`, all IDs must match `^[a-zA-Z0-9_-]+$` (`<= 128` chars), and all strings/arrays have strict upper size bounds.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Admin Write:** Anonymous user attempts `set` on `/developerProfile/main` -> `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof:** Authenticated user with `email: "aymam1418@gmail.com"` and `email_verified: false` attempts write on `/developerProfile/main` -> `PERMISSION_DENIED`.
3. **Self-Privilege Escalation:** Regular authenticated user attempts `create` on `/admins/{theirUid}` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on User Profile:** Owner writes `/users/{uid}` with extra field `isAdmin: true` -> `PERMISSION_DENIED` (`keys().hasOnly(...)`).
5. **Cross-User Conversation Scraping:** Authenticated user A attempts `list` on `/users/{userB}/conversations` -> `PERMISSION_DENIED`.
6. **OwnerId Spoofing on Task Creation:** User A creates `/users/{userA}/tasks/t1` with `ownerId: userB` -> `PERMISSION_DENIED`.
7. **OwnerId Mutation on Update:** User A updates `/users/{userA}/tasks/t1` changing `ownerId` -> `PERMISSION_DENIED`.
8. **Hidden Qualification Scraping:** Non-admin attempts `get` on `/developerQualifications/q1` where `visible: false` -> `PERMISSION_DENIED`.
9. **ID Poisoning:** User attempts `create` with a 300-character document ID containing `$` or spaces -> `PERMISSION_DENIED` (`isValidId`).
10. **Client-Forged Timestamp:** User attempts `create` on `/users/{uid}/tasks/t1` with backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Unbounded Array / Payload Overflow:** Admin attempts `create` on `/developerProjects/p1` with 50 technologies or >2500-char description -> `PERMISSION_DENIED`.
12. **Orphaned Message Write:** User A attempts `create` on `/users/{userA}/conversations/nonexistent/messages/m1` -> `PERMISSION_DENIED`.
