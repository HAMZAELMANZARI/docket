import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Mail,
  Plus,
  Share2,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  CreateTeamMemberInput,
  Task,
  TeamMember,
  TeamRole,
} from '../types/task';
import { computeTeamWorkload, TEAM_ROLES } from '../utils/taskLogic';

interface TeamPanelProps {
  tasks: readonly Task[];
  teamMembers: readonly TeamMember[];
  currentUserEmail?: string;
  disabled?: boolean;
  onAddMember: (
    input: CreateTeamMemberInput,
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onRemoveMember: (memberId: string) => void;
  onViewMemberTasks: (memberId: string) => void;
  onOpenTask: (task: Task) => void;
  onBackToTasks: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'TM';
}

export function TeamPanel({
  tasks,
  teamMembers,
  currentUserEmail,
  disabled = false,
  onAddMember,
  onRemoveMember,
  onViewMemberTasks,
  onOpenTask,
  onBackToTasks,
}: TeamPanelProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamRole>('Contributor');
  const [responsibility, setResponsibility] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const workloadList = useMemo(
    () => computeTeamWorkload(tasks, teamMembers),
    [tasks, teamMembers],
  );

  const collaborativeTasks = useMemo(
    () =>
      tasks.filter((task) => {
        const isSharedWithMe =
          Boolean(currentUserEmail) &&
          Boolean(task.ownerEmail) &&
          task.ownerEmail!.toLowerCase() !== currentUserEmail!.toLowerCase();
        const hasCollaborators = (task.collaboratorEmails?.length ?? 0) > 0;
        const hasResponsibility = Boolean(task.assigneeName || task.responsibility);
        return isSharedWithMe || hasCollaborators || hasResponsibility;
      }),
    [tasks, currentUserEmail],
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (disabled || submitting) return;
    setSubmitting(true);
    try {
      const result = await onAddMember({
        name,
        email,
        role,
        responsibility,
      });
      if (!result.ok) {
        setError(result.error ?? 'Unable to add collaborator.');
        return;
      }
      setName('');
      setEmail('');
      setRole('Contributor');
      setResponsibility('');
      setError(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-testid="team-panel" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Team &amp; Responsibilities
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Assign collaborators, define ownership areas, and share tasks across teammates.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToTasks}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Tasks</span>
        </button>
      </div>

      {/* Add Collaborator Form */}
      <section
        aria-label="Add team collaborator"
        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5"
      >
        <div className="flex items-center gap-2 mb-3">
          <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Add Collaborator &amp; Responsibility
          </h3>
        </div>

        <form
          data-testid="add-team-member-form"
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end"
        >
          <div className="lg:col-span-3">
            <label
              htmlFor="team-member-name"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Full name
            </label>
            <input
              id="team-member-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g., Maya Lin"
              disabled={disabled}
              className="h-9 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="team-member-email"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Collaborator email
            </label>
            <input
              id="team-member-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="maya@docket.team"
              disabled={disabled}
              className="h-9 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="team-member-role"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Role
            </label>
            <select
              id="team-member-role"
              value={role}
              onChange={(e) => setRole(e.target.value as TeamRole)}
              disabled={disabled}
              className="h-9 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
            >
              {TEAM_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="team-member-responsibility"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Responsibility area
            </label>
            <input
              id="team-member-responsibility"
              type="text"
              value={responsibility}
              onChange={(e) => {
                setResponsibility(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g., QA & Release Sign-off"
              disabled={disabled}
              className="h-9 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-1">
            <button
              type="submit"
              data-testid="add-team-member-submit"
              disabled={disabled || submitting}
              className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-md bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </form>

        {error && (
          <p role="alert" className="mt-2.5 text-xs font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </section>

      {/* Team Roster */}
      <section
        aria-label="Team directory and workload"
        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Team Roster &amp; Ownership
            </h3>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {workloadList.length} {workloadList.length === 1 ? 'member' : 'members'}
          </span>
        </div>

        {workloadList.length > 0 ? (
          <ul
            data-testid="team-member-list"
            className="divide-y divide-slate-200 dark:divide-slate-800"
          >
            {workloadList.map((member) => (
              <li
                key={member.memberId}
                data-testid="team-member-row"
                className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {getInitials(member.name)}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {member.name}
                      </span>
                      <span className="text-xs font-medium text-blue-700 dark:text-blue-400">
                        {member.role}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Owns: <span className="font-medium">{member.responsibility}</span>
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                      <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{member.email}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:shrink-0">
                  <div className="text-left sm:text-right">
                    <p className="font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                      {member.active} active · {member.completed} done
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {member.completionRate}% completion
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onViewMemberTasks(member.memberId)}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                  >
                    <span>View tasks</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  {!disabled && (
                    <button
                      type="button"
                      data-testid={`remove-team-member-${member.memberId}`}
                      aria-label={`Remove ${member.name} from team`}
                      onClick={() => onRemoveMember(member.memberId)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 dark:text-slate-500 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-6 text-sm text-slate-500 dark:text-slate-400">
            No collaborators added yet. Add a teammate above to start assigning tasks and responsibilities.
          </p>
        )}
      </section>

      {/* Shared & Assigned Tasks Matrix */}
      <section
        aria-label="Responsibility and shared task matrix"
        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Shared &amp; Assigned Responsibilities
            </h3>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {collaborativeTasks.length} {collaborativeTasks.length === 1 ? 'task' : 'tasks'}
          </span>
        </div>

        {collaborativeTasks.length > 0 ? (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {collaborativeTasks.map((task) => {
              const isSharedWithMe =
                Boolean(currentUserEmail) &&
                Boolean(task.ownerEmail) &&
                task.ownerEmail!.toLowerCase() !== currentUserEmail!.toLowerCase();
              return (
                <li
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span
                        className={`text-sm font-medium ${
                          task.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </span>
                      {isSharedWithMe && (
                        <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400">
                          Shared by {task.ownerEmail}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span>{task.category}</span>
                      {task.assigneeName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-700 dark:text-slate-200 font-medium">
                            Assignee: {task.assigneeName}
                          </span>
                        </>
                      )}
                      {task.responsibility && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Scope: {task.responsibility}</span>
                        </>
                      )}
                      {(task.collaboratorEmails?.length ?? 0) > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[11px]">
                            {task.collaboratorEmails!.length}{' '}
                            {task.collaboratorEmails!.length === 1
                              ? 'collaborator'
                              : 'collaborators'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenTask(task)}
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    {isSharedWithMe ? 'Inspect' : 'Edit'}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-4 py-6 text-sm text-slate-500 dark:text-slate-400">
            Assign a teammate or add collaborator emails on any task to coordinate shared responsibilities.
          </p>
        )}
      </section>
    </div>
  );
}
