import { useState } from 'react';
import {
  ArrowRight,
  CheckSquare,
  Maximize2,
  MessageSquare,
  Moon,
  ShieldCheck,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { AccountMenu } from './AccountMenu';
import type { UserProfile } from '../types/admin';
import type { ThemeMode } from '../utils/storage';

interface LandingPageProps {
  userProfile: UserProfile | null;
  authLoading: boolean;
  authError: string | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenWorkspace: () => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/hero_docket_workspace_1795525215982.jpg';

export function LandingPage({
  userProfile,
  authLoading,
  authError,
  theme,
  onToggleTheme,
  onSignIn,
  onSignOut,
  onOpenWorkspace,
}: LandingPageProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar Contract: Brand wordmark — 4 single-line links — 1 primary action */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/90 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            Docket
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <a
              href="#focus-mode"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Focus Mode
            </a>
            <a
              href="#team-chat"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Team Chat
            </a>
            <a
              href="#analytics"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Analytics
            </a>
            <a
              href="#security"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Cloud Sync
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="landing-header-theme-toggle"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/70 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <AccountMenu
              userProfile={userProfile}
              authLoading={authLoading}
              context="landing"
              onSignIn={onSignIn}
              onSignOut={onSignOut}
              onOpenWorkspace={onOpenWorkspace}
            />
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="mx-auto max-w-6xl px-4 pt-8 pb-8 sm:px-6 sm:pt-12 sm:pb-10 lg:px-8 lg:pt-16 lg:pb-12">
          {authError && (
            <div
              role="alert"
              className="mb-6 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-4 py-3 text-sm text-red-700 dark:text-red-300"
            >
              {authError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6 space-y-5 sm:space-y-6">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Focus Mode · Team Chat · 30-Day Analytics · Cloud Firestore
              </p>

              <h1 className="font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance text-[clamp(2rem,6vw,3.35rem)] leading-[1.08]">
                Focused execution, live team chat, and clear progress.
              </h1>

              <p className="max-w-xl text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Docket unites distraction-free Focus Mode, per-task and all-team chat channels, 30-day completion analytics, and browser reminder alerts inside a responsive workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  data-testid={userProfile ? 'landing-open-workspace' : 'landing-try-local'}
                  onClick={onOpenWorkspace}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 sm:py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{userProfile ? 'Open Workspace' : 'Open Local Workspace'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {userProfile && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Signed in as{' '}
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {userProfile.displayName}
                  </span>{' '}
                  · {userProfile.role}
                </p>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[220px] sm:min-h-[280px] overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                {imageFailed ? (
                  <div className="flex h-full min-h-[220px] sm:min-h-[280px] flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-white to-blue-50 dark:from-slate-900 dark:via-slate-950 dark:to-blue-950/30 p-8 text-center">
                    <CheckSquare className="h-10 w-10 text-blue-600 dark:text-blue-400 mb-3" aria-hidden="true" />
                    <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      Docket Workspace
                    </p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Focus Mode, team chat threads, and 30-day analytics.
                    </p>
                  </div>
                ) : (
                  <img
                    src={HERO_IMAGE_PATH}
                    alt="Minimalist studio desk with an open structured planner notebook and slate fountain pen in daylight"
                    referrerPolicy="no-referrer"
                    onError={() => setImageFailed(true)}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            </div>
          </div>

          {/* 4-column workflow summary strip */}
          <div className="mt-8 sm:mt-10 grid grid-cols-2 lg:grid-cols-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
            <div className="px-4 py-3.5 sm:px-5 sm:py-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Single-Task View</p>
              <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                Focus
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Zero-clutter execution mode
              </p>
            </div>
            <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Messaging Scope</p>
              <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                Task &amp; All
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Team chat threads &amp; standups
              </p>
            </div>
            <div className="px-4 py-3.5 sm:px-5 sm:py-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Velocity Window</p>
              <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                30d
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Daily completion trends &amp; alerts
              </p>
            </div>
            <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Storage Backend</p>
              <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                Firestore
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Real-time sync &amp; RBAC rules
              </p>
            </div>
          </div>
        </section>

        {/* Capabilities Asymmetric Bento Grid */}
        <section
          id="capabilities"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-10 sm:py-14 lg:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-7 sm:space-y-8">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
                Built for calm execution across desktop and mobile
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Plan tasks with timed browser alerts, isolate one active item in Focus Mode, collaborate in team threads, and track 30-day completion velocity.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3">
              <article
                id="focus-mode"
                className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 p-5 sm:p-6 space-y-3"
              >
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    01. Focus Mode &amp; Timed Browser Alerts
                  </h3>
                  <Maximize2 className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl">
                  Press F or tap Focus on any active task to hide the sidebar and metadata pills, centering only the current title, notes, and completion action. Scheduled reminders surface 2 hours ahead and trigger background browser notifications when reached.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200/80 dark:border-slate-800">
                  <span className="font-medium text-blue-700 dark:text-blue-400">
                    Single-task canvas
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Previous / Next stepper</span>
                  <span aria-hidden="true">·</span>
                  <span>Background tab notifications</span>
                </div>
              </article>

              <article
                id="team-chat"
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-3"
              >
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    02. Team Chat &amp; Ownership
                  </h3>
                  <MessageSquare className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Post workspace-wide standups in #All Team or jump straight into task-scoped threads, paired with collaborator roles and shared responsibilities.
                </p>
              </article>

              <article
                id="analytics"
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-3"
              >
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    03. 30-Day Analytics &amp; Progress
                  </h3>
                  <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Visualize daily and cumulative completion trends over the past 30 days alongside live category progress bars, bulk actions, and recent searches.
                </p>
              </article>

              <article
                id="security"
                className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 p-5 sm:p-6 space-y-3"
              >
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    04. Cloud Firestore Persistence &amp; Admin Panel
                  </h3>
                  <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl">
                  Sign in with Google to sync tasks, categories, collaborators, and team chat threads in real time to Cloud Firestore. Administrators manage workspace roles, user status, and audit logs under strict schema security rules.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200/80 dark:border-slate-800">
                  <span>Google Sign-In</span>
                  <span aria-hidden="true">·</span>
                  <span>Shared collaborator sync</span>
                  <span aria-hidden="true">·</span>
                  <span>Local workspace import</span>
                </div>
              </article>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 sm:py-6 text-xs text-slate-500 dark:text-slate-400 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-slate-900 dark:text-slate-100">
              Docket
            </span>
            <span aria-hidden="true">·</span>
            <span>Focus Mode, Team Chat &amp; Analytics</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              data-testid="landing-theme-toggle"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Light mode</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dark mode</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Workspace
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
