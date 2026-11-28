export type TaskPriority = 'low' | 'medium' | 'high';

export type TaskCategory = string;

export type TaskRepeatFrequency = 'none' | 'daily' | 'weekly' | 'monthly';

export type ReminderStatus = 'none' | 'scheduled' | 'approaching' | 'overdue';

export type TaskStatusFilter = 'all' | 'active' | 'completed';

export type TaskSortOption =
  | 'manual'
  | 'createdDesc'
  | 'priorityDesc'
  | 'dueDateAsc'
  | 'titleAsc';

export type TeamRole = 'Lead' | 'Contributor' | 'Reviewer';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  responsibility: string;
  ownerId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTeamMemberInput {
  name: string;
  email: string;
  role: TeamRole;
  responsibility: string;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  completed: boolean;
  completedAt?: string | null; // ISO timestamp when completed
  archived?: boolean;
  archivedAt?: string | null; // ISO timestamp when archived
  priority: TaskPriority;
  category: TaskCategory;
  dueDate: string | null; // YYYY-MM-DD or null
  reminderAt: string | null; // YYYY-MM-DDTHH:mm or null
  repeat: TaskRepeatFrequency;
  recurrenceSpawned?: boolean;
  sortOrder?: number;
  ownerId?: string;
  ownerEmail?: string;
  assigneeId?: string | null;
  assigneeName?: string | null;
  assigneeEmail?: string | null;
  responsibility?: string | null;
  collaboratorEmails?: string[];
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface CreateTaskInput {
  title: string;
  notes?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  dueDate?: string | null;
  reminderAt?: string | null;
  repeat?: TaskRepeatFrequency;
  assigneeId?: string | null;
  assigneeName?: string | null;
  assigneeEmail?: string | null;
  responsibility?: string | null;
  collaboratorEmails?: string[];
}

export interface UpdateTaskInput {
  title?: string;
  notes?: string;
  completed?: boolean;
  completedAt?: string | null;
  archived?: boolean;
  archivedAt?: string | null;
  priority?: TaskPriority;
  category?: TaskCategory;
  dueDate?: string | null;
  reminderAt?: string | null;
  repeat?: TaskRepeatFrequency;
  assigneeId?: string | null;
  assigneeName?: string | null;
  assigneeEmail?: string | null;
  responsibility?: string | null;
  collaboratorEmails?: string[];
}

export interface TaskFilterState {
  status: TaskStatusFilter;
  category: TaskCategory | 'All';
  priority: TaskPriority | 'All';
  assigneeId?: string | 'All' | 'unassigned';
  query: string;
  sortBy: TaskSortOption;
}

export interface TaskStats {
  total: number;
  active: number;
  completed: number;
  highPriorityActive: number;
  completionRate: number;
}

export interface CategoryProgress {
  category: string;
  total: number;
  completed: number;
  active: number;
  percentage: number;
}

export interface CompletionDayPoint {
  date: string; // YYYY-MM-DD
  label: string; // Short axis label e.g. Nov 24
  completed: number;
  cumulativeCompleted: number;
}

export interface MemberWorkload {
  memberId: string;
  name: string;
  email: string;
  role: TeamRole;
  responsibility: string;
  total: number;
  active: number;
  completed: number;
  completionRate: number;
}

export type ChatChannelType = 'all' | 'task';

export interface TeamChatMessage {
  id: string;
  workspaceOwnerId?: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  channelType: ChatChannelType;
  taskId: string;
  taskTitle: string;
  body: string;
  participantEmails: string[];
  createdAt: string;
}

export interface CreateChatMessageInput {
  channelType: ChatChannelType;
  taskId?: string | null;
  taskTitle?: string | null;
  body: string;
  senderId?: string;
  senderName?: string;
  senderEmail?: string;
  workspaceOwnerId?: string;
  participantEmails?: string[];
}


