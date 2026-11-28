import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  LogIn,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import { FIREBASE_PROJECT_META } from '../firebase';
import type {
  AdminAuditLog,
  CategoryRecord,
  UserProfile,
} from '../types/admin';
import type { Task } from '../types/task';
import { computeCategoryProgress } from '../utils/taskLogic';

interface AdminPanelProps {
  userProfile: UserProfile | null;
  isAdmin: boolean;
  users: readonly UserProfile[];
  workspaceTasks: readonly Task[];
  workspaceCategories: readonly CategoryRecord[];
  auditLogs: readonly AdminAuditLog[];
  onSignIn: () => void;
  onSetUserRole: (targetUser: UserProfile, role: 'admin' | 'member') => Promise<void>;
  onSetUserStatus: (targetUser: UserProfile, status: 'active' | 'suspended') => Promise<void>;
  onToggleWorkspaceTask: (task: Task) => Promise<void>;
  onDeleteWorkspaceTask: (task: Task) => Promise<void>;
  onDeleteWorkspaceCategory: (category: CategoryRecord) => Promise<void>;
}

type AdminTab = 'users' | 'tasks' | 'categories' | 'logs';

export function AdminPanel({
  userProfile,
  isAdmin,
  users,
  workspaceTasks,
  workspaceCategories,
  auditLogs,
  onSignIn,
  onSetUserRole,
  onSetUserStatus,
  onToggleWorkspaceTask,
  onDeleteWorkspaceTask,
  onDeleteWorkspaceCategory,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [queryText, setQueryText] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const normalizedQuery = queryText.trim().toLowerCase();

  const filteredUsers = useMemo(() => {
    if (!normalizedQuery) return users;
    return users.filter(
      (u) =>
        u.email.toLowerCase().includes(normalizedQuery) ||
        u.displayName.toLowerCase().includes(normalizedQuery) ||
        u.role.toLowerCase().includes(normalizedQuery),
    );
  }, [users, normalizedQuery]);

  const filteredTasks = useMemo(() => {
    if (!normalizedQuery) return workspaceTasks;
    return workspaceTasks.filter(
      (t) =>
        t.title.toLowerCase().includes(normalizedQuery) ||
        t.category.toLowerCase().includes(normalizedQuery) ||
        (t.ownerEmail ?? '').toLowerCase().includes(normalizedQuery),
    );
  }, [workspaceTasks, normalizedQuery]);

  const uniqueCategoryNames = useMemo(() => {
    const names = new Set<string>();
    workspaceCategories.forEach((c) => names.add(c.name));
    workspaceTasks.forEach((t) => names.add(t.category));
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [workspaceCategories, workspaceTasks]);

  const categoryProgress = useMemo(
    () => computeCategoryProgress(workspaceTasks, uniqueCategoryNames),
    [workspaceTasks, uniqueCategoryNames],
  );

  const taskCountByOwner = useMemo(() => {
    const counts = new Map<string, number>();
    for (const task of workspaceTasks) {
      if (task.ownerId) {
        counts.set(task.ownerId, (counts.get(task.ownerId) ?? 0) + 1);
      }
    }
    return counts;
  }, [workspaceTasks]);

  if (!userProfile) {
    return (
      <section
        aria-label="Admin authentication required"
        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8"
      >
        <div className="mx-auto max-w-lg text-center space-y-4">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Database &amp; Admin Panel
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Sign in with your verified Google account to persist tasks in Cloud Firestore and manage workspace users, roles, and audit logs.
            </p>
          </div>
          <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-4 py-3 text-left text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <p className="font-medium text-slate-800 dark:text-slate-100">Provisioned Cloud Firestore</p>
            <p className="font-mono truncate">Project: {FIREBASE_PROJECT_META.projectId}</p>
            <p className="font-mono truncate">Database: {FIREBASE_PROJECT_META.firestoreDatabaseId}</p>
          </div>
          <button
            type="button"
            data-testid="admin-google-signin"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Sign in with Google</span>
          </button>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section
        aria-label="Admin access restricted"
        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8"
      >
        <div className="mx-auto max-w-md text-center space-y-3">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Administrator Access Required
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Signed in as <span className="font-medium text-slate-900 dark:text-slate-100">{userProfile.email}</span> ({userProfile.role}). An administrator must elevate your account before workspace-wide controls become available.
          </p>
        </div>
      </section>
    );
  }

  const totalTasks = workspaceTasks.length;
  const completedTasks = workspaceTasks.filter((t) => t.completed).length;
  const globalRate = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
  const activeUsersCount = users.filter((u) => u.status === 'active').length;

  const runAction = async (key: string, fn: () => Promise<void>) => {
    setBusyKey(key);
    setActionError(null);
    try {
      await fn();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Admin operation failed.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <section
        aria-label="Workspace database overview"
        className="grid grid-cols-2 lg:grid-cols-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800"
      >
        <div className="px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Registered Users</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {users.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {activeUsersCount} active
          </p>
        </div>

        <div className="px-4 py-3.5 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Database Tasks</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {totalTasks}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {completedTasks} completed
          </p>
        </div>

        <div className="px-4 py-3.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Global Completion</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {globalRate}%
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {uniqueCategoryNames.length} categories
          </p>
        </div>

        <div className="px-4 py-3.5 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Audit Events</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {auditLogs.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono">
            Firestore Live
          </p>
        </div>
      </section>

      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          {actionError}
        </div>
      )}

      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
          <div className="inline-flex flex-wrap max-w-full gap-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
            {(
              [
                ['users', `Users (${users.length})`],
                ['tasks', `Tasks (${workspaceTasks.length})`],
                ['categories', `Categories & DB`],
                ['logs', `Audit Log (${auditLogs.length})`],
              ] as const
            ).map(([tabKey, label]) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`rounded px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === tabKey
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {(activeTab === 'users' || activeTab === 'tasks') && (
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder={
                  activeTab === 'users' ? 'Search users or roles...' : 'Search tasks or owners...'
                }
                aria-label="Filter admin records"
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
              />
            </div>
          )}
        </div>

        {activeTab === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">User</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Tasks</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => {
                    const isSelf = user.uid === userProfile.uid;
                    const count = taskCountByOwner.get(user.uid) ?? 0;
                    const roleBusy = busyKey === `role:${user.uid}`;
                    const statusBusy = busyKey === `status:${user.uid}`;

                    return (
                      <tr key={user.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                              {user.displayName} {isSelf && <span className="text-xs text-slate-400 dark:text-slate-500">(You)</span>}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-medium ${
                              user.role === 'admin'
                                ? 'text-blue-700 dark:text-blue-400'
                                : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {user.role === 'admin' ? (
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : null}
                            <span className="capitalize">{user.role}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                              user.status === 'active'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                user.status === 'active' ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-red-600 dark:bg-red-400'
                              }`}
                              aria-hidden="true"
                            />
                            <span className="capitalize">{user.status}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                          {count}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={isSelf || roleBusy}
                              onClick={() =>
                                runAction(`role:${user.uid}`, () =>
                                  onSetUserRole(
                                    user,
                                    user.role === 'admin' ? 'member' : 'admin',
                                  ),
                                )
                              }
                              className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {user.role === 'admin' ? 'Demote' : 'Make Admin'}
                            </button>
                            <button
                              type="button"
                              disabled={isSelf || statusBusy}
                              onClick={() =>
                                runAction(`status:${user.uid}`, () =>
                                  onSetUserStatus(
                                    user,
                                    user.status === 'active' ? 'suspended' : 'active',
                                  ),
                                )
                              }
                              className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {user.status === 'active' ? (
                                <>
                                  <UserX className="h-3 w-3 text-red-600 dark:text-red-400" aria-hidden="true" />
                                  <span>Suspend</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                  <span>Activate</span>
                                </>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Task</th>
                  <th className="px-4 py-2.5">Owner</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Priority</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No matching workspace tasks found.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((task) => (
                    <tr key={task.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 max-w-xs">
                        <p
                          className={`font-medium truncate ${
                            task.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 truncate max-w-[180px]">
                        {task.ownerEmail ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">{task.category}</td>
                      <td className="px-4 py-3 text-xs capitalize text-slate-700 dark:text-slate-300">
                        {task.priority}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={busyKey === `task:${task.id}`}
                            onClick={() =>
                              runAction(`task:${task.id}`, () =>
                                onToggleWorkspaceTask(task),
                              )
                            }
                            className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45"
                          >
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            <span>{task.completed ? 'Reopen' : 'Complete'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyKey === `del-task:${task.id}`}
                            onClick={() =>
                              runAction(`del-task:${task.id}`, () =>
                                onDeleteWorkspaceTask(task),
                              )
                            }
                            aria-label={`Delete task ${task.title}`}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 disabled:opacity-45"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="p-4 space-y-6">
            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                <Database className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <span>Firestore Database Configuration</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 text-xs text-slate-600 dark:text-slate-400 font-mono">
                <p className="truncate">Project ID: {FIREBASE_PROJECT_META.projectId}</p>
                <p className="truncate">Database ID: {FIREBASE_PROJECT_META.firestoreDatabaseId}</p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Workspace Category Completion
              </h3>
              {categoryProgress.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No categories recorded in Firestore yet.</p>
              ) : (
                <div className="space-y-3">
                  {categoryProgress.map(({ category, completed, total, percentage }) => (
                    <div key={category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200">{category}</span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {completed}/{total} completed ({percentage}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${
                            total > 0 && percentage === 100
                              ? 'bg-emerald-600 dark:bg-emerald-500'
                              : 'bg-blue-600 dark:bg-blue-500'
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {workspaceCategories.length > 0 && (
              <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Category Documents ({workspaceCategories.length})
                </h3>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-md border border-slate-200 dark:border-slate-800">
                  {workspaceCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-slate-800 dark:text-slate-200">{cat.name}</span>
                        <span className="ml-2 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                          owner: {cat.ownerId.slice(0, 8)}…
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={busyKey === `del-cat:${cat.id}`}
                        onClick={() =>
                          runAction(`del-cat:${cat.id}`, () =>
                            onDeleteWorkspaceCategory(cat),
                          )
                        }
                        className="rounded border border-slate-200 dark:border-slate-700 px-2 py-1 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 disabled:opacity-45"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Time</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No administrative actions recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-700 dark:text-slate-300 truncate max-w-[160px]">
                        {log.actorEmail}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-800 dark:text-slate-200">{log.summary}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
