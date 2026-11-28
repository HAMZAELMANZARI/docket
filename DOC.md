# Docket — Developer Documentation

## Overview

Docket is a client-side React application with optional Firebase cloud sync. The app runs as a Vite SPA; Firebase provides Google authentication, Firestore persistence, and admin/workspace data.

## Runtime Modes

### Signed out (Local mode)
- Data stored in browser localStorage keys defined in `src/utils/storage.ts`.
- Tasks, categories, team members, chat messages, theme, sidebar, notifications, sound, and recent searches persist locally.
- Seed/demo data may be loaded by storage/task utilities.

### Signed in (Cloud mode)
- Firebase Auth user drives profile bootstrap via `ensureUserProfile`.
- Firestore subscriptions load user tasks/categories/team/chat; shared tasks and admin collections load based on role/permissions.
- Local tasks can be imported to cloud (`importLocalTasksToCloud`).

## Key Modules

| Path | Responsibility |
| --- | --- |
| `src/App.tsx` | Top-level orchestration: auth, subscriptions, view state, handlers, local/cloud selection. |
| `src/firebase.ts` | Firebase app/auth/firestore init, admin bootstrap email, Firestore error wrapper. |
| `src/services/firestoreService.ts` | Firestore mapping, validation, CRUD, subscriptions, admin operations, audit logging. |
| `src/utils/taskLogic.ts` | Task/domain logic: filtering, sorting, stats, reminders, recurrence, validation, chat/team helpers. |
| `src/utils/storage.ts` | LocalStorage load/save for local workspace and UI preferences. |
| `src/utils/blueprintSanitizer.ts` | Payload sanitization/validation aligned with Firestore rule boundaries. |
| `src/types/task.ts` | Task, team, chat, filter/sort, stats types. |
| `src/types/admin.ts` | User profile, roles/status, admin audit/category record types. |
| `src/components/*` | Feature UI: composer, rows, toolbar, sidebar, panels, modals, landing/focus views. |

## Data Model (App-level)

### Task
Core fields include `title`, `notes`, `completed`, `archived`, `priority`, `category`, `dueDate`, `reminderAt`, `repeat`, assignee/responsibility/collaborators, owner metadata, timestamps, and ordering.

### Team/Chat
Team members have role/responsibility/contact info. Chat messages support `all` and task channels, with sender/workspace/participant metadata.

### Admin
User profiles include role/status; admin audit logs record privileged actions. Categories can be workspace/admin managed.

## Firestore & Security

- Rules: `firestore.rules`
- Spec: `security_spec.md`

Important invariants from spec:
- Verified identity required for private reads/mutations.
- Users can only read own PII; admins allowed per rules.
- No self-escalation of role/status.
- Owner-scoped task/category writes; suspended users blocked.
- Strict key/size/enum/timestamp validation.
- Admin logs append-only.

## Development

```bash
pnpm install
pnpm dev
pnpm lint
pnpm test
pnpm build
```

## Build/Config Notes

- Vite config: `vite.config.ts`. Includes Tailwind, React plugin, and build hook copying `src/assets` into `dist/src/assets` for root-relative asset URLs. Warns at build time when Firebase config is missing.
- Vercel: `vercel.json` pins the Vite framework, pnpm frozen-lockfile install, `pnpm build`, `dist/` output, and SPA fallback. `FIREBASE_CONFIG` must be set as a Vercel environment variable; the local config file is untracked.
- TypeScript: `tsconfig.json`.
- Lint script currently runs type checking (`tsc --noEmit`).
- Tests currently target utility tests: `src/utils/*.test.ts`.

## Operational Notes

- A stale Vite dev process may hold port 3001/3000 lock; check running process before starting another dev server.
- Firebase behavior depends on a valid config from untracked `firebase-applet-config.json` or `FIREBASE_CONFIG`, plus environment/rule configuration.
- Do not commit secrets; use `.env.local`/secret managers.
