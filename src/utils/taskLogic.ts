import type {
  CategoryProgress,
  ChatChannelType,
  CompletionDayPoint,
  CreateChatMessageInput,
  CreateTaskInput,
  CreateTeamMemberInput,
  MemberWorkload,
  ReminderStatus,
  Task,
  TaskCategory,
  TaskFilterState,
  TaskPriority,
  TaskRepeatFrequency,
  TaskStats,
  TeamChatMessage,
  TeamMember,
  TeamRole,
  UpdateTaskInput,
} from '../types/task';

export const TASK_CATEGORIES: readonly TaskCategory[] = [
  'Work',
  'Engineering',
  'Design',
  'Personal',
] as const;

export const TASK_PRIORITIES: readonly TaskPriority[] = ['high', 'medium', 'low'] as const;

export const TASK_REPEAT_OPTIONS: readonly {
  value: TaskRepeatFrequency;
  label: string;
}[] = [
  { value: 'none', label: 'No repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
] as const;

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export interface ValidationResult {
  valid: boolean;
  error: string | null;
  normalizedTitle: string;
}

export function validateTaskTitle(rawTitle: string): ValidationResult {
  const normalizedTitle = rawTitle.trim();
  if (!normalizedTitle) {
    return {
      valid: false,
      error: 'Task title is required.',
      normalizedTitle: '',
    };
  }
  if (normalizedTitle.length > 160) {
    return {
      valid: false,
      error: 'Task title must be 160 characters or fewer.',
      normalizedTitle,
    };
  }
  return {
    valid: true,
    error: null,
    normalizedTitle,
  };
}

export function validateCategoryName(
  rawName: string,
  existingCategories: readonly string[],
): { valid: boolean; error: string | null; normalizedName: string } {
  const normalizedName = rawName.trim();
  if (!normalizedName) {
    return {
      valid: false,
      error: 'Category name is required.',
      normalizedName: '',
    };
  }
  if (normalizedName.length > 32) {
    return {
      valid: false,
      error: 'Category name must be 32 characters or fewer.',
      normalizedName,
    };
  }
  if (normalizedName.toLowerCase() === 'all') {
    return {
      valid: false,
      error: '"All" is a reserved view name.',
      normalizedName,
    };
  }
  const duplicate = existingCategories.some(
    (cat) => cat.toLowerCase() === normalizedName.toLowerCase(),
  );
  if (duplicate) {
    return {
      valid: false,
      error: 'Category already exists.',
      normalizedName,
    };
  }
  return {
    valid: true,
    error: null,
    normalizedName,
  };
}

export function generateTaskId(now: Date = new Date()): string {
  const randomSuffix = Math.random().toString(36).slice(2, 7);
  return `task_${now.getTime()}_${randomSuffix}`;
}

export function formatRepeatLabel(repeat: TaskRepeatFrequency | undefined): string | null {
  switch (repeat) {
    case 'daily':
      return 'Repeats daily';
    case 'weekly':
      return 'Repeats weekly';
    case 'monthly':
      return 'Repeats monthly';
    default:
      return null;
  }
}

function formatUtcDateIso(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDateParts(isoDate: string | null): { year: number; month: number; day: number } | null {
  if (!isoDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function calculateNextDueDate(
  currentDueDate: string | null,
  frequency: Exclude<TaskRepeatFrequency, 'none'>,
  referenceDate: Date = new Date(),
): string {
  const parsed = parseIsoDateParts(currentDueDate);
  const baseYear = parsed ? parsed.year : referenceDate.getFullYear();
  const baseMonth = parsed ? parsed.month : referenceDate.getMonth() + 1;
  const baseDay = parsed ? parsed.day : referenceDate.getDate();

  if (frequency === 'daily') {
    const next = new Date(Date.UTC(baseYear, baseMonth - 1, baseDay + 1));
    return formatUtcDateIso(next);
  }

  if (frequency === 'weekly') {
    const next = new Date(Date.UTC(baseYear, baseMonth - 1, baseDay + 7));
    return formatUtcDateIso(next);
  }

  // Monthly: advance 1 calendar month, clamping day to the last day of target month
  const targetMonthIndex = baseMonth; // 0-indexed next month = (baseMonth - 1) + 1
  const targetYear = baseYear + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = targetMonthIndex % 12; // 0..11
  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetYear, normalizedMonth + 1, 0),
  ).getUTCDate();
  const clampedDay = Math.min(baseDay, lastDayOfTargetMonth);
  return formatUtcDateIso(new Date(Date.UTC(targetYear, normalizedMonth, clampedDay)));
}

export function parseCollaboratorEmailsInput(rawInput: string | readonly string[] | undefined): string[] {
  if (!rawInput) return [];
  const items = Array.isArray(rawInput)
    ? rawInput
    : String(rawInput).split(/[\s,;]+/);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const clean = String(item ?? '').trim().toLowerCase();
    if (clean && clean.length <= 254 && emailRegex.test(clean) && !seen.has(clean)) {
      seen.add(clean);
      result.push(clean);
      if (result.length >= 10) break;
    }
  }
  return result;
}

export function generateNextOccurrence(
  completedTask: Task,
  now: Date = new Date(),
  id?: string,
): Task | null {
  const repeat = completedTask.repeat ?? 'none';
  if (repeat === 'none') {
    return null;
  }

  const timestamp = now.toISOString();
  const nextDueDate = calculateNextDueDate(completedTask.dueDate, repeat, now);
  let nextReminderAt: string | null = null;
  if (completedTask.reminderAt) {
    const { date, time } = splitReminderDateAndTime(completedTask.reminderAt);
    if (date && time) {
      const nextRemDate = calculateNextDueDate(date, repeat, now);
      nextReminderAt = `${nextRemDate}T${time}`;
    }
  }

  return {
    id: id ?? generateTaskId(new Date(now.getTime() + 1)),
    title: completedTask.title,
    notes: completedTask.notes,
    completed: false,
    completedAt: null,
    priority: completedTask.priority,
    category: completedTask.category,
    dueDate: nextDueDate,
    reminderAt: nextReminderAt,
    repeat,
    recurrenceSpawned: false,
    assigneeId: completedTask.assigneeId ?? null,
    assigneeName: completedTask.assigneeName ?? null,
    assigneeEmail: completedTask.assigneeEmail ?? null,
    responsibility: completedTask.responsibility ?? null,
    collaboratorEmails: completedTask.collaboratorEmails
      ? [...completedTask.collaboratorEmails]
      : [],
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createTask(
  input: CreateTaskInput,
  now: Date = new Date(),
  id?: string,
): Task {
  const validation = validateTaskTitle(input.title);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Invalid task title.');
  }
  const timestamp = now.toISOString();
  const trimmedDue = input.dueDate?.trim() ? input.dueDate.trim() : null;
  const trimmedReminder =
    input.reminderAt?.trim() && parseReminderDateTime(input.reminderAt.trim())
      ? input.reminderAt.trim()
      : null;

  return {
    id: id ?? generateTaskId(now),
    title: validation.normalizedTitle,
    notes: (input.notes ?? '').trim(),
    completed: false,
    completedAt: null,
    archived: false,
    archivedAt: null,
    priority: input.priority ?? 'medium',
    category: input.category ?? 'Work',
    dueDate: trimmedDue,
    reminderAt: trimmedReminder,
    repeat: input.repeat ?? 'none',
    recurrenceSpawned: false,
    assigneeId: input.assigneeId?.trim() ? input.assigneeId.trim() : null,
    assigneeName: input.assigneeName?.trim() ? input.assigneeName.trim() : null,
    assigneeEmail: input.assigneeEmail?.trim() ? input.assigneeEmail.trim().toLowerCase() : null,
    responsibility: input.responsibility?.trim() ? input.responsibility.trim().slice(0, 80) : null,
    collaboratorEmails: parseCollaboratorEmailsInput(input.collaboratorEmails),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function addTask(tasks: readonly Task[], newTask: Task): Task[] {
  return [newTask, ...tasks];
}

export function updateTask(
  tasks: readonly Task[],
  id: string,
  patch: UpdateTaskInput & { recurrenceSpawned?: boolean },
  now: Date = new Date(),
): Task[] {
  if (patch.title !== undefined) {
    const validation = validateTaskTitle(patch.title);
    if (!validation.valid) {
      throw new Error(validation.error ?? 'Invalid task title.');
    }
  }

  const timestamp = now.toISOString();

  return tasks.map((task) => {
    if (task.id !== id) {
      return task;
    }
    const nextTitle =
      patch.title !== undefined ? patch.title.trim() : task.title;
    const nextNotes =
      patch.notes !== undefined ? patch.notes.trim() : task.notes;
    const nextDueDate =
      patch.dueDate !== undefined
        ? patch.dueDate && patch.dueDate.trim()
          ? patch.dueDate.trim()
          : null
        : task.dueDate;
    const nextReminderAt =
      patch.reminderAt !== undefined
        ? patch.reminderAt &&
          patch.reminderAt.trim() &&
          parseReminderDateTime(patch.reminderAt.trim())
          ? patch.reminderAt.trim()
          : null
        : (task.reminderAt ?? null);
    const resetSpawned =
      patch.recurrenceSpawned !== undefined
        ? patch.recurrenceSpawned
        : patch.completed === false || (patch.repeat !== undefined && patch.repeat !== task.repeat)
          ? false
          : task.recurrenceSpawned;

    const nextResponsibility =
      patch.responsibility !== undefined
        ? patch.responsibility && patch.responsibility.trim()
          ? patch.responsibility.trim().slice(0, 80)
          : null
        : (task.responsibility ?? null);
    const nextCollaborators =
      patch.collaboratorEmails !== undefined
        ? parseCollaboratorEmailsInput(patch.collaboratorEmails)
        : (task.collaboratorEmails ?? []);
    const nextCompleted =
      patch.completed !== undefined ? patch.completed : task.completed;
    const nextCompletedAt =
      patch.completedAt !== undefined
        ? patch.completedAt
        : patch.completed !== undefined
          ? patch.completed
            ? (task.completed ? (task.completedAt ?? timestamp) : timestamp)
            : null
          : (task.completedAt ?? null);

    return {
      ...task,
      ...patch,
      title: nextTitle,
      notes: nextNotes,
      completed: nextCompleted,
      completedAt: nextCompletedAt,
      dueDate: nextDueDate,
      reminderAt: nextReminderAt,
      repeat: patch.repeat ?? task.repeat ?? 'none',
      recurrenceSpawned: resetSpawned,
      responsibility: nextResponsibility,
      collaboratorEmails: nextCollaborators,
      updatedAt: timestamp,
    };
  });
}

export function toggleTaskCompletion(
  tasks: readonly Task[],
  id: string,
  now: Date = new Date(),
): Task[] {
  const target = tasks.find((t) => t.id === id);
  if (!target) {
    return [...tasks];
  }

  const nextCompleted = !target.completed;
  const repeat = target.repeat ?? 'none';
  const completedAt = nextCompleted ? now.toISOString() : null;

  if (nextCompleted && repeat !== 'none' && !target.recurrenceSpawned) {
    const nextOccurrence = generateNextOccurrence(target, now);
    const updatedTasks = updateTask(
      tasks,
      id,
      { completed: true, completedAt, recurrenceSpawned: true },
      now,
    );
    return nextOccurrence ? addTask(updatedTasks, nextOccurrence) : updatedTasks;
  }

  return updateTask(tasks, id, { completed: nextCompleted, completedAt }, now);
}

export function deleteTask(tasks: readonly Task[], id: string): Task[] {
  return tasks.filter((task) => task.id !== id);
}

export function clearCompletedTasks(tasks: readonly Task[]): Task[] {
  return tasks.filter((task) => Boolean(task.archived) || !task.completed);
}

export function batchCompleteTasks(
  tasks: readonly Task[],
  ids: readonly string[],
  now: Date = new Date(),
): Task[] {
  const targetIds = new Set(ids);
  if (targetIds.size === 0) return [...tasks];

  const timestamp = now.toISOString();
  const spawnedOccurrences: Task[] = [];
  let spawnCounter = 1;

  const updated = tasks.map((task) => {
    if (!targetIds.has(task.id) || task.completed) {
      return task;
    }

    const repeat = task.repeat ?? 'none';
    if (repeat !== 'none' && !task.recurrenceSpawned) {
      const nextOccurrence = generateNextOccurrence(
        task,
        new Date(now.getTime() + spawnCounter),
      );
      spawnCounter += 1;
      if (nextOccurrence) {
        spawnedOccurrences.push(nextOccurrence);
      }
      return {
        ...task,
        completed: true,
        completedAt: timestamp,
        recurrenceSpawned: true,
        updatedAt: timestamp,
      };
    }

    return {
      ...task,
      completed: true,
      completedAt: timestamp,
      updatedAt: timestamp,
    };
  });

  return [...spawnedOccurrences, ...updated];
}

export function batchDeleteTasks(
  tasks: readonly Task[],
  ids: readonly string[],
): Task[] {
  const targetIds = new Set(ids);
  if (targetIds.size === 0) return [...tasks];
  return tasks.filter((task) => !targetIds.has(task.id));
}

export function removeCategoryAndReassignTasks(
  categories: readonly string[],
  tasks: readonly Task[],
  categoryToRemove: string,
  now: Date = new Date(),
): {
  removed: boolean;
  categories: string[];
  tasks: Task[];
  fallbackCategory: string | null;
} {
  if (categories.length <= 1 || !categories.includes(categoryToRemove)) {
    return {
      removed: false,
      categories: [...categories],
      tasks: [...tasks],
      fallbackCategory: null,
    };
  }

  const nextCategories = categories.filter((cat) => cat !== categoryToRemove);
  const fallbackCategory = nextCategories[0];
  const timestamp = now.toISOString();

  const nextTasks = tasks.map((task) =>
    task.category === categoryToRemove
      ? { ...task, category: fallbackCategory, updatedAt: timestamp }
      : task,
  );

  return {
    removed: true,
    categories: nextCategories,
    tasks: nextTasks,
    fallbackCategory,
  };
}

export function reorderTasks(
  tasks: readonly Task[],
  sourceId: string,
  targetId: string,
): Task[] {
  if (sourceId === targetId) {
    return [...tasks];
  }
  const sourceIndex = tasks.findIndex((t) => t.id === sourceId);
  const targetIndex = tasks.findIndex((t) => t.id === targetId);
  if (sourceIndex === -1 || targetIndex === -1) {
    return [...tasks];
  }

  const next = [...tasks];
  const [moved] = next.splice(sourceIndex, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

export function moveTaskByOffset(
  tasks: readonly Task[],
  id: string,
  offset: -1 | 1,
  visibleIds?: readonly string[],
): Task[] {
  if (visibleIds && visibleIds.length > 0) {
    const visibleIndex = visibleIds.indexOf(id);
    if (visibleIndex === -1) return [...tasks];
    const nextVisibleIndex = visibleIndex + offset;
    if (nextVisibleIndex < 0 || nextVisibleIndex >= visibleIds.length) {
      return [...tasks];
    }
    return reorderTasks(tasks, id, visibleIds[nextVisibleIndex]);
  }

  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return [...tasks];
  const nextIndex = index + offset;
  if (nextIndex < 0 || nextIndex >= tasks.length) {
    return [...tasks];
  }
  return reorderTasks(tasks, id, tasks[nextIndex].id);
}

export function filterAndSortTasks(
  tasks: readonly Task[],
  filters: TaskFilterState,
): Task[] {
  const normalizedQuery = filters.query.trim().toLowerCase();

  const filtered = tasks.filter((task) => {
    if (filters.status === 'active' && task.completed) return false;
    if (filters.status === 'completed' && !task.completed) return false;
    if (filters.category !== 'All' && task.category !== filters.category) {
      return false;
    }
    if (filters.priority !== 'All' && task.priority !== filters.priority) {
      return false;
    }
    if (filters.assigneeId && filters.assigneeId !== 'All') {
      if (filters.assigneeId === 'unassigned') {
        if (task.assigneeId) return false;
      } else if (task.assigneeId !== filters.assigneeId) {
        return false;
      }
    }
    if (normalizedQuery) {
      const inTitle = task.title.toLowerCase().includes(normalizedQuery);
      const inNotes = task.notes.toLowerCase().includes(normalizedQuery);
      const inCategory = task.category.toLowerCase().includes(normalizedQuery);
      const inAssignee = (task.assigneeName ?? '').toLowerCase().includes(normalizedQuery);
      const inResponsibility = (task.responsibility ?? '').toLowerCase().includes(normalizedQuery);
      if (!inTitle && !inNotes && !inCategory && !inAssignee && !inResponsibility) return false;
    }
    return true;
  });

  if (filters.sortBy === 'manual') {
    return filtered;
  }

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'priorityDesc') {
      const diff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      if (diff !== 0) return diff;
      return b.createdAt.localeCompare(a.createdAt);
    }
    if (filters.sortBy === 'dueDateAsc') {
      if (a.dueDate && b.dueDate) {
        const diff = a.dueDate.localeCompare(b.dueDate);
        if (diff !== 0) return diff;
      } else if (a.dueDate && !b.dueDate) {
        return -1;
      } else if (!a.dueDate && b.dueDate) {
        return 1;
      }
      return b.createdAt.localeCompare(a.createdAt);
    }
    if (filters.sortBy === 'titleAsc') {
      return a.title.localeCompare(b.title);
    }
    // createdDesc
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function computeTaskStats(tasks: readonly Task[]): TaskStats {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const active = total - completed;
  const highPriorityActive = tasks.filter(
    (t) => !t.completed && t.priority === 'high',
  ).length;
  const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);

  return {
    total,
    active,
    completed,
    highPriorityActive,
    completionRate,
  };
}

export function computeCategoryProgress(
  tasks: readonly Task[],
  categories: readonly string[],
): CategoryProgress[] {
  return categories.map((category) => {
    let total = 0;
    let completed = 0;
    for (const task of tasks) {
      if (task.category === category) {
        total += 1;
        if (task.completed) {
          completed += 1;
        }
      }
    }
    const active = total - completed;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    return {
      category,
      total,
      completed,
      active,
      percentage,
    };
  });
}

export function formatDueDate(dueDate: string | null): string | null {
  if (!dueDate) return null;
  const parts = dueDate.split('-');
  if (parts.length !== 3) return dueDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const date = new Date(year, month, day);
  if (Number.isNaN(date.getTime())) return dueDate;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function isDueOverdue(
  dueDate: string | null,
  completed: boolean,
  todayIsoDate: string,
): boolean {
  if (!dueDate || completed) return false;
  return dueDate < todayIsoDate;
}

export function parseReminderDateTime(reminderAt: string | null | undefined): Date | null {
  if (!reminderAt) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(reminderAt.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hours = Number(match[4]);
  const minutes = Number(match[5]);
  if (hours > 23 || minutes > 59) return null;

  const parsed = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day ||
    parsed.getHours() !== hours ||
    parsed.getMinutes() !== minutes
  ) {
    return null;
  }
  return parsed;
}

export function splitReminderDateAndTime(reminderAt: string | null | undefined): {
  date: string;
  time: string;
} {
  if (!reminderAt) return { date: '', time: '' };
  const parsed = parseReminderDateTime(reminderAt);
  if (!parsed) return { date: '', time: '' };
  const [date, time] = reminderAt.trim().split('T');
  return { date: date ?? '', time: time ?? '' };
}

export function combineReminderDateAndTime(
  date: string,
  time: string,
  fallbackDate?: string,
): string | null {
  const cleanDate = date.trim();
  const cleanTime = time.trim();
  if (!cleanDate && !cleanTime) {
    return null;
  }
  const effectiveDate = cleanDate || (fallbackDate?.trim() ?? '');
  const effectiveTime = cleanTime || '09:00';
  if (!effectiveDate) return null;
  const combined = `${effectiveDate}T${effectiveTime}`;
  return parseReminderDateTime(combined) ? combined : null;
}

export function getReminderStatus(
  reminderAt: string | null | undefined,
  completed: boolean,
  now: Date = new Date(),
  approachingWindowMinutes: number = 120,
): ReminderStatus {
  if (!reminderAt || completed) return 'none';
  const target = parseReminderDateTime(reminderAt);
  if (!target) return 'none';
  const diffMs = target.getTime() - now.getTime();
  if (diffMs < 0) return 'overdue';
  if (diffMs <= approachingWindowMinutes * 60 * 1000) return 'approaching';
  return 'scheduled';
}

function formatReminderClock(date: Date, now: Date): string {
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const timeText = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  if (sameDay) {
    return `Today, ${timeText}`;
  }
  const dateText = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  return `${dateText}, ${timeText}`;
}

export function formatReminderDisplay(
  reminderAt: string | null | undefined,
  completed: boolean,
  now: Date = new Date(),
  approachingWindowMinutes: number = 120,
): { status: ReminderStatus; label: string } | null {
  if (!reminderAt) return null;
  const target = parseReminderDateTime(reminderAt);
  if (!target) return null;

  const formattedClock = formatReminderClock(target, now);
  if (completed) {
    return { status: 'none', label: `Reminder ${formattedClock}` };
  }

  const status = getReminderStatus(reminderAt, completed, now, approachingWindowMinutes);
  if (status === 'approaching') {
    const minsLeft = Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 60000));
    if (minsLeft <= 1) {
      return { status, label: 'Reminder in <1m · Approaching' };
    }
    if (minsLeft < 60) {
      return { status, label: `Reminder in ${minsLeft}m · Approaching` };
    }
    const hours = Math.floor(minsLeft / 60);
    const remMins = minsLeft % 60;
    const duration = remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
    return { status, label: `Reminder in ${duration} · Approaching` };
  }

  if (status === 'overdue') {
    return { status, label: `Reminder overdue (${formattedClock})` };
  }

  return { status, label: `Reminder ${formattedClock}` };
}

export function recordRecentSearch(
  history: readonly string[],
  rawQuery: string,
  maxItems: number = 6,
): string[] {
  const normalized = rawQuery.trim();
  if (!normalized) {
    return [...history];
  }
  const lower = normalized.toLowerCase();
  const filtered = history.filter((item) => item.trim().toLowerCase() !== lower);
  return [normalized, ...filtered].slice(0, Math.max(1, maxItems));
}

export function removeRecentSearch(
  history: readonly string[],
  queryToRemove: string,
): string[] {
  const lower = queryToRemove.trim().toLowerCase();
  return history.filter((item) => item.trim().toLowerCase() !== lower);
}

// --- Analytics & Team Collaboration ---

export const TEAM_ROLES: readonly TeamRole[] = ['Lead', 'Contributor', 'Reviewer'] as const;

function toLocalIsoDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function extractLocalDateKey(isoTimestampOrDate: string | null | undefined): string | null {
  if (!isoTimestampOrDate) return null;
  const trimmed = isoTimestampOrDate.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return toLocalIsoDateKey(parsed);
}

export function buildCompletionHistory30Days(
  tasks: readonly Task[],
  referenceDate: Date = new Date(),
): CompletionDayPoint[] {
  const dayCounts = new Map<string, number>();
  const windowDays: { date: string; label: string }[] = [];

  for (let offset = 29; offset >= 0; offset -= 1) {
    const d = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - offset,
    );
    const key = toLocalIsoDateKey(d);
    const label = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    windowDays.push({ date: key, label });
    dayCounts.set(key, 0);
  }

  const windowStartKey = windowDays[0]?.date ?? '';
  let priorCompleted = 0;

  for (const task of tasks) {
    if (!task.completed) continue;
    const completedKey = extractLocalDateKey(task.completedAt ?? task.updatedAt);
    if (!completedKey) continue;
    if (dayCounts.has(completedKey)) {
      dayCounts.set(completedKey, (dayCounts.get(completedKey) ?? 0) + 1);
    } else if (completedKey < windowStartKey) {
      priorCompleted += 1;
    }
  }

  let runningCumulative = priorCompleted;
  return windowDays.map(({ date, label }) => {
    const completed = dayCounts.get(date) ?? 0;
    runningCumulative += completed;
    return {
      date,
      label,
      completed,
      cumulativeCompleted: runningCumulative,
    };
  });
}

export function validateTeamMemberInput(
  input: CreateTeamMemberInput,
  existingMembers: readonly TeamMember[],
): { valid: boolean; error: string | null; normalized: CreateTeamMemberInput } {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const responsibility = input.responsibility.trim();
  const role: TeamRole = TEAM_ROLES.includes(input.role) ? input.role : 'Contributor';

  if (!name) {
    return {
      valid: false,
      error: 'Collaborator name is required.',
      normalized: { name: '', email, role, responsibility },
    };
  }
  if (name.length > 100) {
    return {
      valid: false,
      error: 'Name must be 100 characters or fewer.',
      normalized: { name, email, role, responsibility },
    };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || email.length > 254 || !emailRegex.test(email)) {
    return {
      valid: false,
      error: 'Valid collaborator email is required.',
      normalized: { name, email, role, responsibility },
    };
  }
  const duplicate = existingMembers.some(
    (member) => member.email.trim().toLowerCase() === email,
  );
  if (duplicate) {
    return {
      valid: false,
      error: 'A collaborator with this email already exists.',
      normalized: { name, email, role, responsibility },
    };
  }
  if (!responsibility) {
    return {
      valid: false,
      error: 'Responsibility area is required.',
      normalized: { name, email, role, responsibility },
    };
  }
  if (responsibility.length > 80) {
    return {
      valid: false,
      error: 'Responsibility area must be 80 characters or fewer.',
      normalized: { name, email, role, responsibility },
    };
  }

  return {
    valid: true,
    error: null,
    normalized: { name, email, role, responsibility },
  };
}

export function createTeamMemberRecord(
  input: CreateTeamMemberInput,
  existingMembers: readonly TeamMember[],
  now: Date = new Date(),
  id?: string,
): TeamMember {
  const validation = validateTeamMemberInput(input, existingMembers);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Invalid team member details.');
  }
  const timestamp = now.toISOString();
  const randomSuffix = Math.random().toString(36).slice(2, 7);
  return {
    id: id ?? `tm_${now.getTime()}_${randomSuffix}`,
    name: validation.normalized.name,
    email: validation.normalized.email,
    role: validation.normalized.role,
    responsibility: validation.normalized.responsibility,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function computeTeamWorkload(
  tasks: readonly Task[],
  teamMembers: readonly TeamMember[],
): MemberWorkload[] {
  return teamMembers.map((member) => {
    const memberEmailLower = member.email.trim().toLowerCase();
    let total = 0;
    let completed = 0;
    for (const task of tasks) {
      const matchesId = task.assigneeId === member.id;
      const matchesEmail =
        !task.assigneeId &&
        Boolean(task.assigneeEmail) &&
        task.assigneeEmail!.trim().toLowerCase() === memberEmailLower;
      if (matchesId || matchesEmail) {
        total += 1;
        if (task.completed) {
          completed += 1;
        }
      }
    }
    const active = total - completed;
    const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);
    return {
      memberId: member.id,
      name: member.name,
      email: member.email,
      role: member.role,
      responsibility: member.responsibility,
      total,
      active,
      completed,
      completionRate,
    };
  });
}

// --- Browser Notification API Reminder Scheduling ---

export const DEFAULT_NOTIFICATION_PAST_WINDOW_MS = 24 * 60 * 60 * 1000;

export function getReminderNotificationKey(taskId: string, reminderAt: string): string {
  return `${taskId}::${reminderAt.trim()}`;
}

export function findDueRemindersToNotify(
  tasks: readonly Task[],
  now: Date = new Date(),
  notifiedKeys: ReadonlySet<string> = new Set(),
  maxPastWindowMs: number = DEFAULT_NOTIFICATION_PAST_WINDOW_MS,
): Task[] {
  const nowMs = now.getTime();
  const dueTasks: Task[] = [];

  for (const task of tasks) {
    if (task.completed || task.archived || !task.reminderAt) continue;
    const target = parseReminderDateTime(task.reminderAt);
    if (!target) continue;

    const diffMs = nowMs - target.getTime();
    if (diffMs < 0 || diffMs > maxPastWindowMs) continue;

    const key = getReminderNotificationKey(task.id, task.reminderAt);
    if (!notifiedKeys.has(key)) {
      dueTasks.push(task);
    }
  }

  return dueTasks;
}

export function findNextReminderDelayMs(
  tasks: readonly Task[],
  now: Date = new Date(),
  notifiedKeys: ReadonlySet<string> = new Set(),
  maxDelayMs: number = 24 * 60 * 60 * 1000,
): number | null {
  const nowMs = now.getTime();
  let earliestDelay: number | null = null;

  for (const task of tasks) {
    if (task.completed || task.archived || !task.reminderAt) continue;
    const target = parseReminderDateTime(task.reminderAt);
    if (!target) continue;

    const key = getReminderNotificationKey(task.id, task.reminderAt);
    if (notifiedKeys.has(key)) continue;

    const delay = target.getTime() - nowMs;
    if (delay < 0) {
      return 0;
    }
    if (delay <= maxDelayMs && (earliestDelay === null || delay < earliestDelay)) {
      earliestDelay = delay;
    }
  }

  return earliestDelay;
}

export function buildReminderNotificationOptions(task: Task): {
  title: string;
  body: string;
  tag: string;
} {
  const parts: string[] = [
    task.category,
    `${task.priority.charAt(0).toUpperCase()}${task.priority.slice(1)} priority`,
  ];
  if (task.assigneeName) {
    parts.push(task.assigneeName);
  }
  const metaLine = parts.join(' · ');
  const notesSnippet = task.notes.trim()
    ? ` — ${task.notes.trim().slice(0, 90)}`
    : '';
  return {
    title: `Reminder: ${task.title}`,
    body: `${metaLine}${notesSnippet}`,
    tag: getReminderNotificationKey(task.id, task.reminderAt ?? ''),
  };
}

// --- Focus Mode Helpers ---

export function getActiveTasksForFocus(tasks: readonly Task[]): Task[] {
  return tasks.filter((task) => !task.completed);
}

export function resolveFocusTask(
  tasks: readonly Task[],
  focusedTaskId: string | null,
): Task | null {
  if (!focusedTaskId) return null;
  return tasks.find((task) => task.id === focusedTaskId) ?? null;
}

export function getNextActiveTaskId(
  tasks: readonly Task[],
  currentTaskId: string | null,
  direction: 1 | -1 = 1,
): string | null {
  const active = getActiveTasksForFocus(tasks);
  if (active.length === 0) return null;
  if (!currentTaskId) {
    return direction === 1 ? active[0].id : active[active.length - 1].id;
  }
  const idx = active.findIndex((t) => t.id === currentTaskId);
  if (idx === -1) {
    return direction === 1 ? active[0].id : active[active.length - 1].id;
  }
  const nextIndex = (idx + direction + active.length) % active.length;
  return active[nextIndex].id;
}

// --- Team Chat Helpers ---

export const CHAT_MESSAGE_MAX_LENGTH = 1000;

export function validateChatMessageBody(rawBody: string): {
  valid: boolean;
  error: string | null;
  normalizedBody: string;
} {
  const normalizedBody = rawBody.trim();
  if (!normalizedBody) {
    return {
      valid: false,
      error: 'Message cannot be empty.',
      normalizedBody: '',
    };
  }
  if (normalizedBody.length > CHAT_MESSAGE_MAX_LENGTH) {
    return {
      valid: false,
      error: `Message must be ${CHAT_MESSAGE_MAX_LENGTH} characters or fewer.`,
      normalizedBody,
    };
  }
  return {
    valid: true,
    error: null,
    normalizedBody,
  };
}

export function createChatMessageRecord(
  input: CreateChatMessageInput,
  now: Date = new Date(),
  id?: string,
): TeamChatMessage {
  const validation = validateChatMessageBody(input.body);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Invalid message body.');
  }

  const channelType: ChatChannelType = input.channelType === 'task' ? 'task' : 'all';
  const taskId = channelType === 'task' ? (input.taskId ?? '').trim() : '';
  const taskTitle = channelType === 'task' ? (input.taskTitle ?? '').trim().slice(0, 160) : '';
  if (channelType === 'task' && (!taskId || !taskTitle)) {
    throw new Error('Task details are required for task-scoped chat.');
  }

  const timestamp = now.toISOString();
  const suffix = Math.random().toString(36).slice(2, 7);

  return {
    id: id ?? `msg_${now.getTime()}_${suffix}`,
    workspaceOwnerId: input.workspaceOwnerId ?? 'local_workspace',
    senderId: input.senderId ?? 'local_user',
    senderName: (input.senderName ?? 'You').trim().slice(0, 100) || 'You',
    senderEmail: (input.senderEmail ?? 'workspace@docket.team').trim().toLowerCase(),
    channelType,
    taskId,
    taskTitle,
    body: validation.normalizedBody,
    participantEmails:
      channelType === 'task' ? parseCollaboratorEmailsInput(input.participantEmails) : [],
    createdAt: timestamp,
  };
}

export function filterChatMessages(
  messages: readonly TeamChatMessage[],
  channelType: ChatChannelType,
  taskId?: string | null,
): TeamChatMessage[] {
  const matching = messages.filter((msg) => {
    if (channelType === 'all') {
      return msg.channelType === 'all';
    }
    return msg.channelType === 'task' && Boolean(taskId) && msg.taskId === taskId;
  });

  return [...matching].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function countMessagesByTask(
  messages: readonly TeamChatMessage[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const msg of messages) {
    if (msg.channelType === 'task' && msg.taskId) {
      counts[msg.taskId] = (counts[msg.taskId] ?? 0) + 1;
    }
  }
  return counts;
}

// --- Voice Dictation (Web Speech API) Helpers ---

export function mergeVoiceTranscript(
  baseText: string,
  spokenTranscript: string,
  maxLength: number = 160,
): string {
  const cleanBase = baseText.trimEnd();
  const cleanSpoken = spokenTranscript.replace(/\s+/g, ' ').trim();
  if (!cleanSpoken) {
    return baseText.slice(0, maxLength);
  }
  const combined = cleanBase ? `${cleanBase} ${cleanSpoken}` : cleanSpoken;
  return combined.slice(0, maxLength);
}

export function formatVoiceRecognitionError(errorCode: string): string | null {
  switch (errorCode) {
    case 'aborted':
      return null;
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission was denied. Allow microphone access in your browser settings.';
    case 'audio-capture':
      return 'No microphone was detected. Connect a microphone and try again.';
    case 'no-speech':
      return 'No speech was detected. Try speaking closer to your microphone.';
    case 'network':
      return 'Voice recognition requires an active network connection.';
    default:
      return 'Unable to transcribe speech right now. Please try typing or recording again.';
  }
}

// --- Category Summary Progress, Blackboard Paper Styling & Team-Member Task Helpers ---

export function computeCategoryFilteredStats(
  tasks: readonly Task[],
  category: string,
): TaskStats {
  const normalized = category.trim();
  const scoped =
    !normalized || normalized === 'All'
      ? tasks
      : tasks.filter((task) => task.category === normalized);
  return computeTaskStats(scoped);
}

export type TaskPaperColorKey =
  | 'canary'
  | 'sky'
  | 'sage'
  | 'rose'
  | 'lavender'
  | 'peach';
export type TaskPinColorKey = 'crimson' | 'amber' | 'cobalt' | 'emerald';

export interface TaskPaperAppearance {
  paperColor: TaskPaperColorKey;
  pinColor: TaskPinColorKey;
  tiltClass: string;
}

const DEFAULT_CATEGORY_PAPER_MAP: Record<string, TaskPaperColorKey> = {
  work: 'canary',
  engineering: 'sky',
  design: 'lavender',
  personal: 'sage',
};

const CUSTOM_CATEGORY_PALETTE: readonly TaskPaperColorKey[] = [
  'peach',
  'rose',
  'canary',
  'sky',
  'lavender',
  'sage',
];

const PAPER_TILTS: readonly string[] = [
  '-rotate-[0.65deg]',
  'rotate-[0.55deg]',
  '-rotate-[0.4deg]',
  'rotate-[0.7deg]',
];

function hashStringDeterministic(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function getCategoryPaperColor(
  category: string,
  categories?: readonly string[],
): TaskPaperColorKey {
  const normalized = category.trim().toLowerCase();
  if (!normalized) return 'canary';
  const mapped = DEFAULT_CATEGORY_PAPER_MAP[normalized];
  if (mapped) return mapped;

  if (categories && categories.length > 0) {
    const customCategories = categories
      .map((c) => c.trim().toLowerCase())
      .filter((c) => c.length > 0 && !DEFAULT_CATEGORY_PAPER_MAP[c]);
    const customIndex = customCategories.indexOf(normalized);
    if (customIndex !== -1) {
      return CUSTOM_CATEGORY_PALETTE[customIndex % CUSTOM_CATEGORY_PALETTE.length];
    }
  }

  return CUSTOM_CATEGORY_PALETTE[
    hashStringDeterministic(normalized) % CUSTOM_CATEGORY_PALETTE.length
  ];
}

export function getTaskPaperAppearance(
  task: Pick<Task, 'id' | 'category' | 'priority' | 'completed'>,
  fallbackIndex: number = 0,
  categories?: readonly string[],
): TaskPaperAppearance {
  const seed = task.id ? hashStringDeterministic(task.id) : Math.abs(fallbackIndex);
  const paperColor = getCategoryPaperColor(task.category, categories);
  const tiltClass = task.completed ? 'rotate-0' : PAPER_TILTS[seed % PAPER_TILTS.length];
  const pinColor: TaskPinColorKey = task.completed
    ? 'emerald'
    : task.priority === 'high'
      ? 'crimson'
      : task.priority === 'medium'
        ? 'amber'
        : 'cobalt';

  return {
    paperColor,
    pinColor,
    tiltClass,
  };
}

export function getLatestMessageByTask(
  messages: readonly TeamChatMessage[],
): Record<string, TeamChatMessage> {
  const latest: Record<string, TeamChatMessage> = {};
  for (const msg of messages) {
    if (msg.channelType !== 'task' || !msg.taskId) continue;
    const prev = latest[msg.taskId];
    if (!prev || msg.createdAt.localeCompare(prev.createdAt) >= 0) {
      latest[msg.taskId] = msg;
    }
  }
  return latest;
}

export interface TaskTeamPersona {
  initials: string;
  senderLabel: string;
  voiceLine: string;
  suggestedUpdate: string;
}

function deriveInitials(label: string): string {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return label.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'TK';
}

export function buildTaskTeamPersona(
  task: Task,
  latestMessage: TeamChatMessage | null,
  now: Date = new Date(),
): TaskTeamPersona {
  const initials = task.assigneeName
    ? deriveInitials(task.assigneeName)
    : deriveInitials(task.title);

  const cleanTitle = task.title.trim();
  const senderLabel = `Task · ${cleanTitle.slice(0, 42)}`;

  const reminderInfo = formatReminderDisplay(task.reminderAt, task.completed, now);
  const collabCount = task.collaboratorEmails?.length ?? 0;

  let voiceLine: string;
  if (latestMessage) {
    const cleanSnippet = latestMessage.body.replace(/\s+/g, ' ').trim();
    const truncated =
      cleanSnippet.length > 72 ? `${cleanSnippet.slice(0, 69)}...` : cleanSnippet;
    voiceLine = `${latestMessage.senderName}: "${truncated}"`;
  } else if (task.completed) {
    voiceLine = task.assigneeName
      ? `Completed with ${task.assigneeName} and logged for the team.`
      : 'Completed and signed off on the board.';
  } else if (reminderInfo?.status === 'overdue' || reminderInfo?.status === 'approaching') {
    voiceLine = task.assigneeName
      ? `Flagging ${task.assigneeName} and the team — ${reminderInfo.label.toLowerCase()}.`
      : `Flagging the team — ${reminderInfo.label.toLowerCase()}.`;
  } else if (task.assigneeName) {
    const scope = task.responsibility ? ` (${task.responsibility})` : '';
    const sharedSuffix =
      collabCount > 0
        ? ` · ${collabCount} collaborator${collabCount === 1 ? '' : 's'}`
        : '';
    voiceLine = `Partnering with ${task.assigneeName}${scope}${sharedSuffix}`;
  } else {
    voiceLine =
      collabCount > 0
        ? `Shared with ${collabCount} collaborator${collabCount === 1 ? '' : 's'} — awaiting an owner.`
        : 'Pinned on the board — claim or assign a teammate.';
  }

  let suggestedUpdate: string;
  if (task.completed) {
    suggestedUpdate = `Wrapping up "${cleanTitle}" (${task.category}) — ready for team sign-off.`;
  } else if (reminderInfo?.status === 'overdue' || reminderInfo?.status === 'approaching') {
    suggestedUpdate = `Heads up team: "${cleanTitle}" (${reminderInfo.label}) needs attention.`;
  } else if (task.assigneeName) {
    suggestedUpdate = `Check-in on "${cleanTitle}": ${task.assigneeName} is driving ${task.responsibility || task.category}.`;
  } else {
    suggestedUpdate = `Looking for a teammate to pick up "${cleanTitle}" in ${task.category}.`;
  }

  return {
    initials,
    senderLabel: senderLabel.slice(0, 100),
    voiceLine,
    suggestedUpdate: suggestedUpdate.slice(0, 1000),
  };
}

// --- Archive Storage Helpers ---

export function getBoardTasks(tasks: readonly Task[]): Task[] {
  return tasks.filter((task) => !task.archived);
}

export function getArchivedTasks(tasks: readonly Task[]): Task[] {
  return tasks
    .filter((task) => Boolean(task.archived))
    .sort((a, b) =>
      (b.archivedAt ?? b.updatedAt).localeCompare(a.archivedAt ?? a.updatedAt),
    );
}

export function archiveTask(
  tasks: readonly Task[],
  id: string,
  now: Date = new Date(),
): Task[] {
  const timestamp = now.toISOString();
  return tasks.map((task) => {
    if (task.id !== id) return task;
    return {
      ...task,
      completed: true,
      completedAt: task.completedAt ?? timestamp,
      archived: true,
      archivedAt: timestamp,
      updatedAt: timestamp,
    };
  });
}

export function archiveCompletedTasks(
  tasks: readonly Task[],
  now: Date = new Date(),
): Task[] {
  const timestamp = now.toISOString();
  return tasks.map((task) => {
    if (task.archived || !task.completed) return task;
    return {
      ...task,
      archived: true,
      archivedAt: timestamp,
      completedAt: task.completedAt ?? timestamp,
      updatedAt: timestamp,
    };
  });
}

export function batchArchiveTasks(
  tasks: readonly Task[],
  ids: readonly string[],
  now: Date = new Date(),
): Task[] {
  const idSet = new Set(ids);
  if (idSet.size === 0) return [...tasks];
  const timestamp = now.toISOString();
  return tasks.map((task) => {
    if (!idSet.has(task.id) || task.archived || !task.completed) {
      return task;
    }
    return {
      ...task,
      archived: true,
      archivedAt: timestamp,
      completedAt: task.completedAt ?? timestamp,
      updatedAt: timestamp,
    };
  });
}

export function restoreArchivedTask(
  tasks: readonly Task[],
  id: string,
  now: Date = new Date(),
): Task[] {
  const timestamp = now.toISOString();
  return tasks.map((task) => {
    if (task.id !== id || !task.archived) return task;
    return {
      ...task,
      archived: false,
      archivedAt: null,
      updatedAt: timestamp,
    };
  });
}

export function clearArchivedTasks(tasks: readonly Task[]): Task[] {
  return tasks.filter((task) => !task.archived);
}

export function filterArchivedTasks(
  archivedTasks: readonly Task[],
  category: TaskCategory | 'All',
  query: string,
): Task[] {
  const normalizedQuery = query.trim().toLowerCase();
  return archivedTasks.filter((task) => {
    if (!task.archived) return false;
    if (category !== 'All' && task.category !== category) return false;
    if (normalizedQuery) {
      const hay = `${task.title} ${task.notes} ${task.category} ${task.assigneeName ?? ''}`.toLowerCase();
      if (!hay.includes(normalizedQuery)) return false;
    }
    return true;
  });
}


