import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Database,
  Home,
  LogIn,
  LogOut,
  RotateCcw,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import type { UserProfile } from '../types/admin';

interface AccountMenuProps {
  userProfile: UserProfile | null;
  authLoading: boolean;
  isAdmin?: boolean;
  context: 'workspace' | 'landing';
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenWorkspace?: () => void;
  onOpenLanding?: () => void;
  onOpenAdmin?: () => void;
  onResetSampleData?: () => void;
}

export function AccountMenu({
  userProfile,
  authLoading,
  isAdmin = false,
  context,
  onSignIn,
  onSignOut,
  onOpenWorkspace,
  onOpenLanding,
  onOpenAdmin,
  onResetSampleData,
}: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [userProfile?.photoURL]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const showPhoto = Boolean(userProfile?.photoURL && !avatarFailed);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        data-testid="account-menu-trigger"
        aria-label={
          userProfile
            ? `Account menu (${userProfile.displayName})`
            : 'Account menu (Sign in or workspace options)'
        }
        aria-expanded={open}
        aria-haspopup="menu"
        title={userProfile ? `${userProfile.displayName} · Account` : 'Account & Sign in'}
        onClick={() => setOpen((prev) => !prev)}
        className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
          open
            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
            : userProfile
              ? 'border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:border-blue-400 dark:hover:border-blue-600'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/70 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        {showPhoto && userProfile ? (
          <img
            src={userProfile.photoURL}
            alt={userProfile.displayName}
            referrerPolicy="no-referrer"
            onError={() => setAvatarFailed(true)}
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          <UserIcon className="h-4 w-4" aria-hidden="true" />
        )}

        <span
          aria-hidden="true"
          className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-slate-900 ${
            userProfile ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
          }`}
        />
      </button>

      {open && (
        <div
          data-testid="account-menu-dropdown"
          role="menu"
          aria-label="Account options"
          className="absolute right-0 top-full z-40 mt-2 w-64 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden"
        >
          <div className="border-b border-slate-100 dark:border-slate-800 px-3.5 py-3">
            {userProfile ? (
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 overflow-hidden">
                  {showPhoto ? (
                    <img
                      src={userProfile.photoURL}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserIcon className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {userProfile.displayName}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {userProfile.email}
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    <Database className="h-3 w-3" aria-hidden="true" />
                    <span>Cloud Firestore · {userProfile.role}</span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <UserIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Local Workspace
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {authLoading
                      ? 'Checking Google session…'
                      : 'Sign in to sync tasks across devices'}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="p-1.5 space-y-0.5">
            {context === 'landing' && onOpenWorkspace && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onOpenWorkspace();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <span>{userProfile ? 'Open Workspace' : 'Open Local Workspace'}</span>
              </button>
            )}

            {context === 'workspace' && isAdmin && onOpenAdmin && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onOpenAdmin();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Shield className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <span>Admin Panel</span>
              </button>
            )}

            {context === 'workspace' && onOpenLanding && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onOpenLanding();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Home className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <span>Product Overview</span>
              </button>
            )}

            {context === 'workspace' && !userProfile && onResetSampleData && (
              <button
                type="button"
                role="menuitem"
                data-testid="account-menu-restore-sample"
                onClick={() => {
                  setOpen(false);
                  onResetSampleData();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <span>Restore Sample Tasks</span>
              </button>
            )}

            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

            {userProfile ? (
              <button
                type="button"
                role="menuitem"
                data-testid="account-menu-signout"
                onClick={() => {
                  setOpen(false);
                  onSignOut();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                role="menuitem"
                data-testid="account-menu-signin"
                onClick={() => {
                  setOpen(false);
                  onSignIn();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign in with Google</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
