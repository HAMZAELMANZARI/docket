import type { Task, TeamChatMessage, TeamMember } from '../types/task';
import { TASK_CATEGORIES } from './taskLogic';

const STORAGE_KEY = 'docket_tasks_v1';
const CATEGORIES_STORAGE_KEY = 'docket_categories_v1';
const THEME_STORAGE_KEY = 'docket_theme_v1';
const RECENT_SEARCHES_STORAGE_KEY = 'docket_recent_searches_v1';
const SIDEBAR_COLLAPSED_STORAGE_KEY = 'docket_sidebar_collapsed_v1';
const TEAM_MEMBERS_STORAGE_KEY = 'docket_team_members_v1';
const TEAM_CHAT_STORAGE_KEY = 'docket_team_chat_v1';
const SIDEBAR_SECTIONS_STORAGE_KEY = 'docket_sidebar_sections_v1';
const NOTIFICATIONS_ENABLED_STORAGE_KEY = 'docket_notifications_enabled_v1';
const NOTIFIED_REMINDERS_STORAGE_KEY = 'docket_notified_reminders_v1';
const SOUND_ENABLED_STORAGE_KEY = 'docket_sound_effects_enabled_v1';

export type ThemeMode = 'light' | 'dark';

export type SidebarSectionKey = 'views' | 'insights' | 'categories' | 'admin';
export type SidebarCollapsedSections = Record<SidebarSectionKey, boolean>;

export const DEFAULT_SIDEBAR_SECTIONS: SidebarCollapsedSections = {
  views: false,
  insights: false,
  categories: false,
  admin: false,
};

export function loadTheme(): ThemeMode {
  if (typeof window === 'undefined') {
    return 'light';
  }
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors gracefully
  }
}

export function loadRecentSearches(): string[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, 6);
  } catch {
    return [];
  }
}

export function saveRecentSearches(searches: readonly string[]): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(searches));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function loadSidebarCollapsed(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveSidebarCollapsed(collapsed: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(collapsed));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function loadSidebarCollapsedSections(): SidebarCollapsedSections {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_SIDEBAR_SECTIONS };
  }
  try {
    const raw = window.localStorage.getItem(SIDEBAR_SECTIONS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SIDEBAR_SECTIONS };
    const parsed = JSON.parse(raw) as Partial<SidebarCollapsedSections>;
    return {
      views: Boolean(parsed.views),
      insights: Boolean(parsed.insights),
      categories: Boolean(parsed.categories),
      admin: Boolean(parsed.admin),
    };
  } catch {
    return { ...DEFAULT_SIDEBAR_SECTIONS };
  }
}

export function saveSidebarCollapsedSections(sections: SidebarCollapsedSections): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(SIDEBAR_SECTIONS_STORAGE_KEY, JSON.stringify(sections));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function loadNotificationsEnabled(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_ENABLED_STORAGE_KEY);
    if (raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function saveNotificationsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(NOTIFICATIONS_ENABLED_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function loadNotifiedReminderKeys(): string[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(NOTIFIED_REMINDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string').slice(-200);
  } catch {
    return [];
  }
}

export function saveNotifiedReminderKeys(keys: readonly string[]): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(
      NOTIFIED_REMINDERS_STORAGE_KEY,
      JSON.stringify(keys.slice(-200)),
    );
  } catch {
    // Ignore storage errors gracefully
  }
}

export function loadSoundEnabled(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }
  try {
    const raw = window.localStorage.getItem(SOUND_ENABLED_STORAGE_KEY);
    if (raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(SOUND_ENABLED_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatLocalDateTime(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function getSeedTeamMembers(now: Date = new Date()): TeamMember[] {
  const timestamp = now.toISOString();
  return [
    {
      id: 'tm_alex',
      name: 'Alex Rivera',
      email: 'alex@docket.team',
      role: 'Lead',
      responsibility: 'Product Roadmap & Release Delivery',
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    {
      id: 'tm_samira',
      name: 'Samira Chen',
      email: 'samira@docket.team',
      role: 'Contributor',
      responsibility: 'Frontend Architecture & Testing',
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    {
      id: 'tm_jordan',
      name: 'Jordan Patel',
      email: 'jordan@docket.team',
      role: 'Reviewer',
      responsibility: 'Design Systems & Accessibility',
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  ];
}

export function loadTeamMembers(): TeamMember[] {
  if (typeof window === 'undefined') {
    return getSeedTeamMembers();
  }
  try {
    const raw = window.localStorage.getItem(TEAM_MEMBERS_STORAGE_KEY);
    if (raw === null) {
      const seed = getSeedTeamMembers();
      window.localStorage.setItem(TEAM_MEMBERS_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return getSeedTeamMembers();
    }
    return parsed.filter(
      (item): item is TeamMember =>
        Boolean(item) &&
        typeof (item as TeamMember).id === 'string' &&
        typeof (item as TeamMember).name === 'string' &&
        typeof (item as TeamMember).email === 'string',
    );
  } catch {
    return getSeedTeamMembers();
  }
}

export function saveTeamMembers(members: readonly TeamMember[]): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(TEAM_MEMBERS_STORAGE_KEY, JSON.stringify(members));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getSeedTasks(now: Date = new Date()): Task[] {
  const dayMs = 24 * 60 * 60 * 1000;
  const isoDateOffset = (days: number) =>
    getTodayIsoDate(new Date(now.getTime() + days * dayMs));
  const approachingReminder = formatLocalDateTime(new Date(now.getTime() + 45 * 60 * 1000));
  const tomorrowMorningReminder = `${isoDateOffset(1)}T09:30`;

  const createdBase = now.getTime();
  const yesterdayIso = new Date(createdBase - 24 * 3600 * 1000).toISOString();

  return [
    {
      id: 'seed_1',
      title: 'Finalize Q4 product roadmap milestones',
      notes: 'Confirm engineering estimates and align launch dates with marketing.',
      completed: false,
      completedAt: null,
      priority: 'high',
      category: 'Work',
      dueDate: isoDateOffset(2),
      reminderAt: approachingReminder,
      repeat: 'none',
      assigneeId: 'tm_alex',
      assigneeName: 'Alex Rivera',
      assigneeEmail: 'alex@docket.team',
      responsibility: 'Roadmap sign-off',
      collaboratorEmails: ['samira@docket.team'],
      createdAt: new Date(createdBase - 5 * 3600 * 1000).toISOString(),
      updatedAt: new Date(createdBase - 5 * 3600 * 1000).toISOString(),
    },
    {
      id: 'seed_2',
      title: 'Refactor task validation & filter unit tests',
      notes: 'Ensure edge cases for whitespace titles and due-date sorting are covered.',
      completed: false,
      completedAt: null,
      priority: 'high',
      category: 'Engineering',
      dueDate: isoDateOffset(1),
      reminderAt: tomorrowMorningReminder,
      repeat: 'none',
      assigneeId: 'tm_samira',
      assigneeName: 'Samira Chen',
      assigneeEmail: 'samira@docket.team',
      responsibility: 'Test coverage & CI',
      collaboratorEmails: ['alex@docket.team'],
      createdAt: new Date(createdBase - 4 * 3600 * 1000).toISOString(),
      updatedAt: new Date(createdBase - 4 * 3600 * 1000).toISOString(),
    },
    {
      id: 'seed_3',
      title: 'Audit spacing and contrast on mobile task rows',
      notes: 'Check 390px viewport touch targets and tabular numeral alignment.',
      completed: false,
      completedAt: null,
      priority: 'medium',
      category: 'Design',
      dueDate: isoDateOffset(4),
      reminderAt: null,
      repeat: 'none',
      assigneeId: 'tm_jordan',
      assigneeName: 'Jordan Patel',
      assigneeEmail: 'jordan@docket.team',
      responsibility: 'UI QA & WCAG AA review',
      collaboratorEmails: [],
      createdAt: new Date(createdBase - 3 * 3600 * 1000).toISOString(),
      updatedAt: new Date(createdBase - 3 * 3600 * 1000).toISOString(),
    },
    {
      id: 'seed_4',
      title: 'Book dental checkup for next Tuesday',
      notes: '',
      completed: false,
      completedAt: null,
      priority: 'low',
      category: 'Personal',
      dueDate: isoDateOffset(6),
      reminderAt: null,
      repeat: 'none',
      assigneeId: null,
      assigneeName: null,
      assigneeEmail: null,
      responsibility: null,
      collaboratorEmails: [],
      createdAt: new Date(createdBase - 2 * 3600 * 1000).toISOString(),
      updatedAt: new Date(createdBase - 2 * 3600 * 1000).toISOString(),
    },
    {
      id: 'seed_5',
      title: 'Publish weekly changelog summary',
      notes: 'Include API latency improvements and accessibility fixes.',
      completed: true,
      completedAt: yesterdayIso,
      priority: 'medium',
      category: 'Work',
      dueDate: isoDateOffset(-1),
      reminderAt: null,
      repeat: 'weekly',
      recurrenceSpawned: true,
      assigneeId: 'tm_alex',
      assigneeName: 'Alex Rivera',
      assigneeEmail: 'alex@docket.team',
      responsibility: 'Release notes',
      collaboratorEmails: ['jordan@docket.team'],
      createdAt: new Date(createdBase - 26 * 3600 * 1000).toISOString(),
      updatedAt: yesterdayIso,
    },
  ];
}

export function loadTasks(): Task[] {
  if (typeof window === 'undefined') {
    return getSeedTasks();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      const seed = getSeedTasks();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return getSeedTasks();
    }
    return parsed.map((item) => {
      const task = item as Task;
      return {
        ...task,
        repeat: task.repeat ?? 'none',
        reminderAt: task.reminderAt ?? null,
        completedAt: task.completed
          ? (task.completedAt ?? task.updatedAt ?? null)
          : null,
        collaboratorEmails: Array.isArray(task.collaboratorEmails)
          ? task.collaboratorEmails
          : [],
      };
    });
  } catch {
    return getSeedTasks();
  }
}

export function saveTasks(tasks: readonly Task[]): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadCategories(): string[] {
  if (typeof window === 'undefined') {
    return [...TASK_CATEGORIES];
  }
  try {
    const raw = window.localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (raw === null) {
      const defaults = [...TASK_CATEGORIES];
      window.localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...TASK_CATEGORIES];
    }
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  } catch {
    return [...TASK_CATEGORIES];
  }
}

export function saveCategories(categories: readonly string[]): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getSeedChatMessages(now: Date = new Date()): TeamChatMessage[] {
  const baseMs = now.getTime();
  return [
    {
      id: 'seed_msg_1',
      workspaceOwnerId: 'local_workspace',
      senderId: 'tm_alex',
      senderName: 'Alex Rivera',
      senderEmail: 'alex@docket.team',
      channelType: 'all',
      taskId: '',
      taskTitle: '',
      body: 'Morning team — use #all-team for daily standups and task threads for milestone handoffs.',
      participantEmails: [],
      createdAt: new Date(baseMs - 45 * 60 * 1000).toISOString(),
    },
    {
      id: 'seed_msg_2',
      workspaceOwnerId: 'local_workspace',
      senderId: 'tm_samira',
      senderName: 'Samira Chen',
      senderEmail: 'samira@docket.team',
      channelType: 'task',
      taskId: 'seed_1',
      taskTitle: 'Finalize Q4 product roadmap milestones',
      body: 'Engineering estimates are ready for review before the Q4 sign-off.',
      participantEmails: ['samira@docket.team'],
      createdAt: new Date(baseMs - 20 * 60 * 1000).toISOString(),
    },
  ];
}

export function loadChatMessages(): TeamChatMessage[] {
  if (typeof window === 'undefined') {
    return getSeedChatMessages();
  }
  try {
    const raw = window.localStorage.getItem(TEAM_CHAT_STORAGE_KEY);
    if (raw === null) {
      const seed = getSeedChatMessages();
      window.localStorage.setItem(TEAM_CHAT_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return getSeedChatMessages();
    }
    return parsed.filter(
      (item): item is TeamChatMessage =>
        Boolean(item) &&
        typeof (item as TeamChatMessage).id === 'string' &&
        typeof (item as TeamChatMessage).body === 'string',
    );
  } catch {
    return getSeedChatMessages();
  }
}

export function saveChatMessages(messages: readonly TeamChatMessage[]): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(TEAM_CHAT_STORAGE_KEY, JSON.stringify(messages));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
