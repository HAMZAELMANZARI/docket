import {
  ArrowLeft,
  Bell,
  BellOff,
  BellRing,
  Maximize2,
  Menu,
  MessageSquare,
  Moon,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AccountMenu } from './AccountMenu';
import type { UserProfile, WorkspaceSection } from '../types/admin';
import type { TaskFilterState } from '../types/task';
import type { ThemeMode } from '../utils/storage';

export type BrowserNotificationPermission =
  | 'default'
  | 'granted'
  | 'denied'
  | 'unsupported';

interface HeaderBarProps {
  filters: TaskFilterState;
  activeSection: WorkspaceSection;
  userProfile: UserProfile | null;
  authLoading: boolean;
  isAdmin: boolean;
  theme: ThemeMode;
  notificationPermission: BrowserNotificationPermission;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  hasActiveTasks: boolean;
  onEnterFocusMode: () => void;
  onToggleNotifications: () => void;
  onToggleSound: () => void;
  onToggleTheme: () => void;
  onSelectSection: (section: WorkspaceSection) => void;
  onOpenMobileMenu: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenLanding: () => void;
  onResetSampleData: () => void;
}

export function HeaderBar({
  filters,
  activeSection,
  userProfile,
  authLoading,
  isAdmin,
  theme,
  notificationPermission,
  notificationsEnabled,
  soundEnabled,
  hasActiveTasks,
  onEnterFocusMode,
  onToggleNotifications,
  onToggleSound,
  onToggleTheme,
  onSelectSection,
  onOpenMobileMenu,
  onSignIn,
  onSignOut,
  onOpenLanding,
  onResetSampleData,
}: HeaderBarProps) {
  let viewLabel = 'All Tasks';
  if (activeSection === 'admin') {
    viewLabel = 'Admin Panel';
  } else if (activeSection === 'archive') {
    viewLabel = 'Archive';
  } else if (activeSection === 'analytics') {
    viewLabel = 'Analytics';
  } else if (activeSection === 'team') {
    viewLabel = 'Team & Responsibilities';
  } else if (activeSection === 'chat') {
    viewLabel = 'Team Chat';
  } else if (filters.status === 'active' && filters.priority === 'high') {
    viewLabel = 'High Priority';
  } else if (filters.status === 'active') {
    viewLabel = 'Active';
  } else if (filters.status === 'completed') {
    viewLabel = 'Completed';
  }

  const categorySuffix =
    activeSection === 'tasks' && filters.category !== 'All'
      ? ` / ${filters.category}`
      : '';

  const alertsActive = notificationPermission === 'granted' && notificationsEnabled;
  const alertsBlocked = notificationPermission === 'denied';
  const notificationLabel =
    notificationPermission === 'unsupported'
      ? 'Browser notifications unavailable'
      : alertsBlocked
        ? 'Browser notifications blocked in site settings'
        : alertsActive
          ? 'Reminder notifications on (click to mute)'
          : notificationPermission === 'granted'
            ? 'Reminder notifications muted (click to enable)'
            : 'Enable browser reminder notifications';

  return (
    <header className="flex h-16 items-center justify-between gap-2 sm:gap-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 sm:px-8">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-blue-600 shrink-0"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 text-sm min-w-0 truncate">
          <span className="hidden sm:inline text-slate-400 dark:text-slate-500 whitespace-nowrap">
            Workspace
          </span>
          <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
            {viewLabel}{categorySuffix}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {activeSection !== 'tasks' && (
          <button
            type="button"
            onClick={() => onSelectSection('tasks')}
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Tasks</span>
          </button>
        )}

        <button
          type="button"
          data-testid="header-focus-mode"
          disabled={!hasActiveTasks}
          onClick={onEnterFocusMode}
          aria-label="Enter Focus Mode"
          title={hasActiveTasks ? 'Enter Focus Mode (F)' : 'No active tasks to focus'}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 hover:text-slate-900 dark:hover:text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden md:inline">Focus Mode</span>
        </button>

        <button
          type="button"
          data-testid="header-chat-btn"
          onClick={() => onSelectSection(activeSection === 'chat' ? 'tasks' : 'chat')}
          aria-label="Open Team Chat"
          aria-pressed={activeSection === 'chat'}
          title="Team Chat"
          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
            activeSection === 'chat'
              ? 'border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/70 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
        </button>

        {notificationPermission !== 'unsupported' && (
          <button
            type="button"
            data-testid="notification-toggle-btn"
            onClick={onToggleNotifications}
            aria-label={notificationLabel}
            aria-pressed={alertsActive}
            title={notificationLabel}
            className={`relative inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
              alertsActive
                ? 'border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100/70 dark:hover:bg-blue-950/70'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/70 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {alertsBlocked || (notificationPermission === 'granted' && !notificationsEnabled) ? (
              <BellOff className="h-4 w-4" aria-hidden="true" />
            ) : alertsActive ? (
              <BellRing className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Bell className="h-4 w-4" aria-hidden="true" />
            )}

            {alertsActive && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400"
              />
            )}
          </button>
        )}

        <button
          type="button"
          data-testid="sound-toggle"
          onClick={onToggleSound}
          aria-label={
            soundEnabled
              ? 'Mute board sound effects'
              : 'Enable board sound effects'
          }
          aria-pressed={soundEnabled}
          title={
            soundEnabled
              ? 'Board sounds on (click to mute)'
              : 'Board sounds muted (click to enable)'
          }
          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
            soundEnabled
              ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 hover:text-slate-900 dark:hover:text-white'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700/70 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          data-testid="theme-toggle"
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
          isAdmin={isAdmin}
          context="workspace"
          onSignIn={onSignIn}
          onSignOut={onSignOut}
          onOpenAdmin={() => onSelectSection('admin')}
          onOpenLanding={onOpenLanding}
          onResetSampleData={onResetSampleData}
        />
      </div>
    </header>
  );
}
