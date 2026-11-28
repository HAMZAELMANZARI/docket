import blueprint from '../../firebase-blueprint.json';
import type {
  AdminAuditAction,
  AdminAuditTargetType,
  UserRole,
  UserStatus,
} from '../types/admin';
import type {
  ChatChannelType,
  Task,
  TaskPriority,
  TaskRepeatFrequency,
  TeamChatMessage,
  TeamMember,
  TeamRole,
} from '../types/task';

type BlueprintEntityProp = {
  maxLength?: number;
  minLength?: number;
  pattern?: string;
  enum?: string[];
};

const entities = blueprint.entities;

function getProp(
  entityName: keyof typeof entities,
  propName: string,
): BlueprintEntityProp {
  const entity = entities[entityName];
  const props = entity.properties as Record<string, BlueprintEntityProp>;
  return props[propName] ?? {};
}

export const BLUEPRINT_LIMITS = {
  idMaxLength: getProp('TaskItem', 'id').maxLength ?? 128,
  idPattern: new RegExp(getProp('TaskItem', 'id').pattern ?? '^[a-zA-Z0-9_\\-]+$'),
  emailMaxLength: getProp('UserProfile', 'email').maxLength ?? 254,
  emailPattern: new RegExp(
    getProp('UserProfile', 'email').pattern ?? '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$',
  ),
  displayNameMaxLength: getProp('UserProfile', 'displayName').maxLength ?? 100,
  photoUrlMaxLength: getProp('UserProfile', 'photoURL').maxLength ?? 500,
  titleMaxLength: getProp('TaskItem', 'title').maxLength ?? 160,
  notesMaxLength: getProp('TaskItem', 'notes').maxLength ?? 1000,
  categoryMaxLength: getProp('TaskItem', 'category').maxLength ?? 32,
  dueDateMaxLength: getProp('TaskItem', 'dueDate').maxLength ?? 10,
  dueDatePattern: new RegExp(
    getProp('TaskItem', 'dueDate').pattern ?? '^$|^\\d{4}-\\d{2}-\\d{2}$',
  ),
  reminderAtMaxLength: getProp('TaskItem', 'reminderAt').maxLength ?? 16,
  reminderAtPattern: new RegExp(
    getProp('TaskItem', 'reminderAt').pattern ?? '^$|^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$',
  ),
  completedAtMaxLength: getProp('TaskItem', 'completedAt').maxLength ?? 32,
  archivedAtMaxLength: getProp('TaskItem', 'archivedAt').maxLength ?? 32,
  assigneeNameMaxLength: getProp('TaskItem', 'assigneeName').maxLength ?? 100,
  responsibilityMaxLength: getProp('TaskItem', 'responsibility').maxLength ?? 80,
  maxCollaborators: 10,
  teamMemberNameMaxLength: getProp('TeamMember', 'name').maxLength ?? 100,
  chatBodyMaxLength: getProp('TeamMessage', 'body').maxLength ?? 1000,
  summaryMaxLength: getProp('AdminAuditLog', 'summary').maxLength ?? 240,
} as const;

export function isValidFirestoreId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= BLUEPRINT_LIMITS.idMaxLength &&
    BLUEPRINT_LIMITS.idPattern.test(id)
  );
}

export function sanitizeFirestoreId(rawId: string): string {
  const cleaned = rawId.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  if (!cleaned) {
    return `id_${Date.now()}`;
  }
  return cleaned.slice(0, BLUEPRINT_LIMITS.idMaxLength);
}

export function sanitizeString(raw: string, maxLength: number): string {
  return raw.trim().slice(0, maxLength);
}

export function sanitizeDueDate(dueDate: string | null | undefined): string {
  if (!dueDate) return '';
  const trimmed = dueDate.trim().slice(0, BLUEPRINT_LIMITS.dueDateMaxLength);
  return BLUEPRINT_LIMITS.dueDatePattern.test(trimmed) ? trimmed : '';
}

export function sanitizeReminderAt(reminderAt: string | null | undefined): string {
  if (!reminderAt) return '';
  const trimmed = reminderAt.trim().slice(0, BLUEPRINT_LIMITS.reminderAtMaxLength);
  return BLUEPRINT_LIMITS.reminderAtPattern.test(trimmed) ? trimmed : '';
}

export function sanitizeCollaboratorEmails(
  emails: readonly string[] | undefined,
): string[] {
  if (!Array.isArray(emails)) return [];
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const raw of emails) {
    const clean = sanitizeString(String(raw ?? ''), BLUEPRINT_LIMITS.emailMaxLength).toLowerCase();
    if (clean && BLUEPRINT_LIMITS.emailPattern.test(clean) && !seen.has(clean)) {
      seen.add(clean);
      valid.push(clean);
      if (valid.length >= BLUEPRINT_LIMITS.maxCollaborators) break;
    }
  }
  return valid;
}

export interface SanitizedTaskCreatePayload {
  id: string;
  ownerId: string;
  ownerEmail: string;
  title: string;
  notes: string;
  completed: boolean;
  completedAt: string;
  archived: boolean;
  archivedAt: string;
  priority: TaskPriority;
  category: string;
  dueDate: string;
  reminderAt: string;
  repeat: TaskRepeatFrequency;
  recurrenceSpawned: boolean;
  sortOrder: number;
  assigneeId: string;
  assigneeName: string;
  assigneeEmail: string;
  responsibility: string;
  collaboratorEmails: string[];
}

export function buildValidatedTaskPayload(
  task: Task,
  ownerId: string,
  ownerEmail: string,
  sortOrder: number,
): SanitizedTaskCreatePayload {
  if (!isValidFirestoreId(task.id)) {
    throw new Error('Invalid task identifier.');
  }
  if (!isValidFirestoreId(ownerId)) {
    throw new Error('Invalid owner identifier.');
  }
  const normalizedEmail = sanitizeString(ownerEmail, BLUEPRINT_LIMITS.emailMaxLength);
  if (!BLUEPRINT_LIMITS.emailPattern.test(normalizedEmail)) {
    throw new Error('Valid owner email is required.');
  }
  const title = sanitizeString(task.title, BLUEPRINT_LIMITS.titleMaxLength);
  if (!title) {
    throw new Error('Task title is required.');
  }
  const category = sanitizeString(task.category, BLUEPRINT_LIMITS.categoryMaxLength);
  if (!category) {
    throw new Error('Task category is required.');
  }

  const rawAssigneeId = sanitizeString(task.assigneeId ?? '', BLUEPRINT_LIMITS.idMaxLength);
  const safeAssigneeId =
    rawAssigneeId && isValidFirestoreId(rawAssigneeId) ? rawAssigneeId : '';
  const rawAssigneeEmail = sanitizeString(
    task.assigneeEmail ?? '',
    BLUEPRINT_LIMITS.emailMaxLength,
  );
  const safeAssigneeEmail =
    rawAssigneeEmail && BLUEPRINT_LIMITS.emailPattern.test(rawAssigneeEmail)
      ? rawAssigneeEmail
      : '';

  return {
    id: task.id,
    ownerId,
    ownerEmail: normalizedEmail,
    title,
    notes: sanitizeString(task.notes ?? '', BLUEPRINT_LIMITS.notesMaxLength),
    completed: Boolean(task.completed),
    completedAt: sanitizeString(
      task.completedAt ?? '',
      BLUEPRINT_LIMITS.completedAtMaxLength,
    ),
    archived: Boolean(task.archived),
    archivedAt: sanitizeString(
      task.archivedAt ?? '',
      BLUEPRINT_LIMITS.archivedAtMaxLength,
    ),
    priority: task.priority,
    category,
    dueDate: sanitizeDueDate(task.dueDate),
    reminderAt: sanitizeReminderAt(task.reminderAt),
    repeat: task.repeat ?? 'none',
    recurrenceSpawned: Boolean(task.recurrenceSpawned),
    sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
    assigneeId: safeAssigneeId,
    assigneeName: sanitizeString(
      task.assigneeName ?? '',
      BLUEPRINT_LIMITS.assigneeNameMaxLength,
    ),
    assigneeEmail: safeAssigneeEmail,
    responsibility: sanitizeString(
      task.responsibility ?? '',
      BLUEPRINT_LIMITS.responsibilityMaxLength,
    ),
    collaboratorEmails: sanitizeCollaboratorEmails(task.collaboratorEmails),
  };
}

export function buildValidatedTeamMemberPayload(
  member: Pick<TeamMember, 'id' | 'name' | 'email' | 'role' | 'responsibility'>,
  ownerId: string,
): {
  id: string;
  ownerId: string;
  name: string;
  email: string;
  role: TeamRole;
  responsibility: string;
} {
  if (!isValidFirestoreId(member.id) || !isValidFirestoreId(ownerId)) {
    throw new Error('Invalid team member or owner identifier.');
  }
  const name = sanitizeString(member.name, BLUEPRINT_LIMITS.teamMemberNameMaxLength);
  if (!name) {
    throw new Error('Team member name is required.');
  }
  const email = sanitizeString(member.email, BLUEPRINT_LIMITS.emailMaxLength).toLowerCase();
  if (!BLUEPRINT_LIMITS.emailPattern.test(email)) {
    throw new Error('Valid team member email is required.');
  }
  const responsibility = sanitizeString(
    member.responsibility,
    BLUEPRINT_LIMITS.responsibilityMaxLength,
  );
  if (!responsibility) {
    throw new Error('Responsibility scope is required.');
  }

  return {
    id: member.id,
    ownerId,
    name,
    email,
    role: member.role,
    responsibility,
  };
}

export function buildValidatedCategoryPayload(
  id: string,
  ownerId: string,
  name: string,
  sortOrder: number,
) {
  if (!isValidFirestoreId(id) || !isValidFirestoreId(ownerId)) {
    throw new Error('Invalid category or owner identifier.');
  }
  const normalizedName = sanitizeString(name, BLUEPRINT_LIMITS.categoryMaxLength);
  if (!normalizedName) {
    throw new Error('Category name is required.');
  }
  return {
    id,
    ownerId,
    name: normalizedName,
    sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
  };
}

export function buildValidatedUserProfilePayload(input: {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  status: UserStatus;
}) {
  if (!isValidFirestoreId(input.uid)) {
    throw new Error('Invalid user identifier.');
  }
  const email = sanitizeString(input.email, BLUEPRINT_LIMITS.emailMaxLength);
  if (!BLUEPRINT_LIMITS.emailPattern.test(email)) {
    throw new Error('Valid email is required.');
  }
  const fallbackName = email.split('@')[0] || 'User';
  const displayName =
    sanitizeString(input.displayName, BLUEPRINT_LIMITS.displayNameMaxLength) ||
    fallbackName;

  return {
    uid: input.uid,
    email,
    displayName,
    photoURL: (input.photoURL ?? '').trim().slice(0, BLUEPRINT_LIMITS.photoUrlMaxLength),
    role: input.role,
    status: input.status,
  };
}

export function buildValidatedAuditLogPayload(input: {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: AdminAuditAction;
  targetType: AdminAuditTargetType;
  targetId: string;
  summary: string;
}) {
  if (
    !isValidFirestoreId(input.id) ||
    !isValidFirestoreId(input.actorUid) ||
    !isValidFirestoreId(input.targetId)
  ) {
    throw new Error('Invalid identifier in audit log.');
  }
  const actorEmail = sanitizeString(input.actorEmail, BLUEPRINT_LIMITS.emailMaxLength);
  if (!BLUEPRINT_LIMITS.emailPattern.test(actorEmail)) {
    throw new Error('Valid actor email is required.');
  }
  const summary = sanitizeString(input.summary, BLUEPRINT_LIMITS.summaryMaxLength);
  if (!summary) {
    throw new Error('Audit summary is required.');
  }
  return {
    id: input.id,
    actorUid: input.actorUid,
    actorEmail,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    summary,
  };
}

export function buildValidatedTeamMessagePayload(
  message: Pick<
    TeamChatMessage,
    | 'id'
    | 'workspaceOwnerId'
    | 'senderId'
    | 'senderName'
    | 'senderEmail'
    | 'channelType'
    | 'taskId'
    | 'taskTitle'
    | 'body'
    | 'participantEmails'
  >,
): {
  id: string;
  workspaceOwnerId: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  channelType: ChatChannelType;
  taskId: string;
  taskTitle: string;
  body: string;
  participantEmails: string[];
} {
  const workspaceOwnerId = message.workspaceOwnerId ?? '';
  if (
    !isValidFirestoreId(message.id) ||
    !isValidFirestoreId(workspaceOwnerId) ||
    !isValidFirestoreId(message.senderId)
  ) {
    throw new Error('Invalid identifier in team chat message.');
  }

  const senderEmail = sanitizeString(
    message.senderEmail,
    BLUEPRINT_LIMITS.emailMaxLength,
  ).toLowerCase();
  if (!BLUEPRINT_LIMITS.emailPattern.test(senderEmail)) {
    throw new Error('Valid sender email is required.');
  }

  const fallbackName = senderEmail.split('@')[0] || 'Member';
  const senderName =
    sanitizeString(message.senderName, BLUEPRINT_LIMITS.teamMemberNameMaxLength) ||
    fallbackName;

  const body = sanitizeString(message.body, BLUEPRINT_LIMITS.chatBodyMaxLength);
  if (!body) {
    throw new Error('Chat message cannot be empty.');
  }

  const channelType: ChatChannelType = message.channelType === 'task' ? 'task' : 'all';
  let taskId = '';
  let taskTitle = '';
  if (channelType === 'task') {
    if (!isValidFirestoreId(message.taskId)) {
      throw new Error('Valid task ID is required for task chat messages.');
    }
    taskId = message.taskId;
    taskTitle = sanitizeString(message.taskTitle, BLUEPRINT_LIMITS.titleMaxLength);
    if (!taskTitle) {
      throw new Error('Task title is required for task chat messages.');
    }
  }

  return {
    id: message.id,
    workspaceOwnerId,
    senderId: message.senderId,
    senderName,
    senderEmail,
    channelType,
    taskId,
    taskTitle,
    body,
    participantEmails:
      channelType === 'task' ? sanitizeCollaboratorEmails(message.participantEmails) : [],
  };
}

