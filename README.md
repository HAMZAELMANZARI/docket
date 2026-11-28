<p align="center">
  <img src="./public/logo.svg" alt="Docket logo" width="120" height="120" />
</p>

# Docket

Task workspace built with React, TypeScript, Vite, and Firebase. Supports local and cloud-backed task management, team collaboration, chat, analytics, reminders, and admin controls.

## License

[MIT](./LICENSE)

## Features

- **Task management**: create, edit, complete, archive, delete, reorder, batch actions, recurring tasks, priorities, categories, due dates, reminders.
- **Views**: landing, board, focus mode, archive, analytics, team, chat, admin panel.
- **Collaboration**: team members, assignees/responsibilities, collaborator emails, task/all chat channels.
- **Cloud sync**: Firebase Auth (Google) + Firestore for user profiles, tasks, categories, team, chat, admin logs.
- **Local fallback**: localStorage-backed workspace when signed out; local tasks can be imported to cloud after sign-in.
- **UX**: dark/light theme, keyboard shortcuts, speech-to-text task entry, browser notifications, sound effects.

## Tech Stack

- React 19 + TypeScript
- Vite 8 + Tailwind CSS 4
- Firebase Auth / Firestore
- Lucide React, Motion, Recharts
- Vitest-style unit tests via `tsx --test` (utility tests)

## Getting Started

### Prerequisites

- Node.js (current LTS recommended)
- pnpm/npm/yarn/bun (repo includes `pnpm-lock.yaml` and `bun.lock`)

### Install

```bash
pnpm install
```

### Environment

Copy `.env.example` to `.env.local` and set values as needed:

```bash
cp .env.example .env.local
```

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Gemini API key. In AI Studio, injected at runtime from Secrets. |
| `APP_URL` | Hosted app URL for self-referential links/callbacks. |
| `FIREBASE_CONFIG` | Firebase web config as JSON. Required when `firebase-applet-config.json` is absent (including Vercel builds). |

Firebase config is read from the untracked `firebase-applet-config.json` when present; otherwise from `FIREBASE_CONFIG`. Set `FIREBASE_CONFIG` in CI/Vercel where the local file is unavailable.

### Run

```bash
pnpm dev
```

Dev server: `http://localhost:3000` (Vite `--host=0.0.0.0 --port=3000`).

## Deploy to Vercel

1. Import the repository in Vercel. `vercel.json` supplies the Vite framework preset, `pnpm install --frozen-lockfile`, `pnpm build`, the `dist/` output directory, and an SPA fallback rewrite.
2. In **Project Settings → Environment Variables**, add `FIREBASE_CONFIG` as the single-line JSON object shown in `.env.example`. `firebase-applet-config.json` is gitignored, so Vercel builds only see the env var; without it the app throws at startup. The build embeds this web config into the client bundle, which is expected (Firebase web configs are public; access is controlled by `firestore.rules`).
3. Add the deployed Vercel domain to **Firebase Console → Authentication → Settings → Authorized domains**, and deploy `firestore.rules` to the same Firebase project.
4. `GEMINI_API_KEY` and `APP_URL` are AI Studio runtime secrets and are not used by this client app; they do not need to be set in Vercel.

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start Vite dev server |
| `pnpm build` | Production build to `dist/` |
| `pnpm preview` | Preview production build |
| `pnpm lint` | TypeScript check (`tsc --noEmit`) |
| `pnpm test` | Run utility tests (`tsx --test src/utils/*.test.ts`) |
| `pnpm clean` | Remove `dist/` and `server.js` |

## Project Structure

```text
.
├── index.html
├── firebase-applet-config.json  # untracked, local only
├── firestore.rules
├── security_spec.md
├── src/
│   ├── App.tsx                  # Main app state, auth, cloud/local wiring
│   ├── main.tsx                 # React entry
│   ├── firebase.ts              # Firebase init/auth/helpers
│   ├── components/              # UI panels, task views, modals
│   ├── services/
│   │   └── firestoreService.ts  # Firestore CRUD/subscriptions/admin ops
│   ├── hooks/                   # Speech-to-text hook
│   ├── types/                   # Task/admin types
│   └── utils/                   # Task logic, storage, shortcuts, sounds, sanitizers
└── vite.config.ts
```

## Security

Firestore access is governed by `firestore.rules` and documented in `security_spec.md`. Key invariants include verified identity, PII isolation, no self-escalation, owner-scoped writes, strict payload validation, and append-only admin audit logs.
