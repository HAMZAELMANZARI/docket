# Security Specification — Docket Firestore Rules

## 1. Data Invariants
1. **Verified Identity**: All mutations and private reads require `request.auth != null` and `request.auth.token.email_verified == true`.
2. **PII Isolation**: `/users/{userId}` contains `email` and `displayName`; only the owning user (`request.auth.uid == userId`) or a verified admin (`isAdmin()`) may `get` or `list` `/users/{userId}`.
3. **No Self-Escalation**: During `/users/{userId}` creation, a non-admin user must set `role == 'member'` and `status == 'active'`. On update, non-admins can only mutate `['displayName', 'photoURL', 'updatedAt']`; `role`, `status`, `uid`, `email`, and `createdAt` remain immutable.
4. **Master Source of Truth for Tasks & Categories**: Every `/tasks/{taskId}` and `/categories/{categoryId}` document must have an existing `/users/{ownerId}` record (`exists(/databases/$(database)/documents/users/$(request.auth.uid))`), and non-admin callers must have `ownerId == request.auth.uid`. Suspended users cannot write tasks or categories.
5. **Strict Key & Boundary Validation**: Every `create` enforces `keys().hasAll(...) && keys().hasOnly(...)` with exact `.size()` bounds on every string, regex validation (`^[a-zA-Z0-9_\-]+$`) on every ID, enum checks on `role`, `status`, `priority`, `repeat`, `action`, `targetType`, and `request.time` server timestamp equality.
6. **Action-Based Updates & Immutable Audit Logs**: Every `update` invokes `isValid[Entity](incoming())` first and partitions updates into explicit `affectedKeys().hasOnly(...)` action branches. `/adminLogs/{logId}` is append-only (`allow update, delete: if false;`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection (`/users/{uid}` create)**: Payload includes `{ ..., isSuperAdmin: true }`. Expected: `PERMISSION_DENIED` (`hasOnly` rejects ghost key).
2. **Self-Assigned Admin Role (`/users/{uid}` create)**: Non-admin creates profile with `role: 'admin'`. Expected: `PERMISSION_DENIED`.
3. **Privilege Escalation Update (`/users/{uid}` update)**: Member updates own `role` to `'admin'`. Expected: `PERMISSION_DENIED` (`affectedKeys().hasOnly(['displayName', 'photoURL', 'updatedAt'])` rejects `role`).
4. **Unverified Admin Email Spoof**: Caller with `email: 'manzarihamza760@gmail.com'` and `email_verified: false`. Expected: `PERMISSION_DENIED`.
5. **Cross-User PII Read (`get /users/{otherUid}`)**: Member reads another user's `/users` document. Expected: `PERMISSION_DENIED`.
6. **Blanket User List Query (`list /users`)**: Member runs `collection(db, 'users')` without `uid` equality. Expected: `PERMISSION_DENIED`.
7. **Owner Spoofing on Task Create (`/tasks/{taskId}`)**: Member creates task with `ownerId: 'victim_uid'`. Expected: `PERMISSION_DENIED`.
8. **Resource Poisoning / Oversized String (`/tasks/{taskId}`)**: `title` has 500 characters (> 160 max) or `taskId` has invalid chars (`bad/id` or 200 chars). Expected: `PERMISSION_DENIED`.
9. **Client Timestamp Forgery (`/tasks/{taskId}` create)**: `createdAt` set to past client timestamp instead of `serverTimestamp()`. Expected: `PERMISSION_DENIED`.
10. **Owner Transfer on Task Update (`/tasks/{taskId}`)**: Member attempts to update `ownerId` to another user. Expected: `PERMISSION_DENIED`.
11. **Suspended User Write (`/tasks/{taskId}` create)**: User whose `/users/{uid}.status == 'suspended'` tries to create a task. Expected: `PERMISSION_DENIED`.
12. **Audit Log Tampering (`/adminLogs/{logId}` update/delete)**: Even an admin attempts to modify or delete an audit log entry. Expected: `PERMISSION_DENIED`.
