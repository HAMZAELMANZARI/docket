import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type {
  AdminAuditAction,
  AdminAuditLog,
  AdminAuditTargetType,
  CategoryRecord,
  UserProfile,
  UserRole,
  UserStatus,
} from '../types/admin';
import type {
  ChatChannelType,
  Task,
  TeamChatMessage,
  TeamMember,
  TeamRole,
  UpdateTaskInput,
} from '../types/task';
import {
  BLUEPRINT_LIMITS,
  buildValidatedAuditLogPayload,
  buildValidatedCategoryPayload,
  buildValidatedTaskPayload,
  buildValidatedTeamMemberPayload,
  buildValidatedTeamMessagePayload,
  buildValidatedUserProfilePayload,
  isValidFirestoreId,
  sanitizeCollaboratorEmails,
  sanitizeDueDate,
  sanitizeFirestoreId,
  sanitizeReminderAt,
  sanitizeString,
} from '../utils/blueprintSanitizer';
import { TASK_CATEGORIES } from '../utils/taskLogic';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return new Date().toISOString();
}

function mapDocToTask(data: Record<string, unknown>, id: string): Task {
  const dueDateRaw = typeof data.dueDate === 'string' ? data.dueDate : '';
  const reminderAtRaw = typeof data.reminderAt === 'string' ? data.reminderAt : '';
  const completedAtRaw = typeof data.completedAt === 'string' ? data.completedAt : '';
  const archivedAtRaw = typeof data.archivedAt === 'string' ? data.archivedAt : '';
  const assigneeIdRaw = typeof data.assigneeId === 'string' ? data.assigneeId : '';
  const assigneeNameRaw = typeof data.assigneeName === 'string' ? data.assigneeName : '';
  const assigneeEmailRaw = typeof data.assigneeEmail === 'string' ? data.assigneeEmail : '';
  const responsibilityRaw = typeof data.responsibility === 'string' ? data.responsibility : '';
  const collaboratorEmails = Array.isArray(data.collaboratorEmails)
    ? data.collaboratorEmails.filter((e): e is string => typeof e === 'string' && e.length > 0)
    : [];

  return {
    id,
    title: typeof data.title === 'string' ? data.title : '',
    notes: typeof data.notes === 'string' ? data.notes : '',
    completed: Boolean(data.completed),
    completedAt: completedAtRaw ? completedAtRaw : null,
    archived: Boolean(data.archived),
    archivedAt: archivedAtRaw ? archivedAtRaw : null,
    priority:
      data.priority === 'high' || data.priority === 'low' || data.priority === 'medium'
        ? data.priority
        : 'medium',
    category: typeof data.category === 'string' ? data.category : 'Work',
    dueDate: dueDateRaw ? dueDateRaw : null,
    reminderAt: reminderAtRaw ? reminderAtRaw : null,
    repeat:
      data.repeat === 'daily' || data.repeat === 'weekly' || data.repeat === 'monthly'
        ? data.repeat
        : 'none',
    recurrenceSpawned: Boolean(data.recurrenceSpawned),
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
    ownerEmail: typeof data.ownerEmail === 'string' ? data.ownerEmail : undefined,
    assigneeId: assigneeIdRaw ? assigneeIdRaw : null,
    assigneeName: assigneeNameRaw ? assigneeNameRaw : null,
    assigneeEmail: assigneeEmailRaw ? assigneeEmailRaw : null,
    responsibility: responsibilityRaw ? responsibilityRaw : null,
    collaboratorEmails,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapDocToTeamMember(data: Record<string, unknown>, id: string): TeamMember {
  const role: TeamRole =
    data.role === 'Lead' || data.role === 'Reviewer' || data.role === 'Contributor'
      ? data.role
      : 'Contributor';
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
    name: typeof data.name === 'string' ? data.name : '',
    email: typeof data.email === 'string' ? data.email : '',
    role,
    responsibility: typeof data.responsibility === 'string' ? data.responsibility : '',
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapDocToTeamMessage(data: Record<string, unknown>, id: string): TeamChatMessage {
  const channelType: ChatChannelType = data.channelType === 'task' ? 'task' : 'all';
  const participantEmails = Array.isArray(data.participantEmails)
    ? data.participantEmails.filter((e): e is string => typeof e === 'string' && e.length > 0)
    : [];
  return {
    id,
    workspaceOwnerId:
      typeof data.workspaceOwnerId === 'string' ? data.workspaceOwnerId : undefined,
    senderId: typeof data.senderId === 'string' ? data.senderId : '',
    senderName: typeof data.senderName === 'string' ? data.senderName : 'Member',
    senderEmail: typeof data.senderEmail === 'string' ? data.senderEmail : '',
    channelType,
    taskId: typeof data.taskId === 'string' ? data.taskId : '',
    taskTitle: typeof data.taskTitle === 'string' ? data.taskTitle : '',
    body: typeof data.body === 'string' ? data.body : '',
    participantEmails,
    createdAt: timestampToIso(data.createdAt),
  };
}

function mapDocToUserProfile(data: Record<string, unknown>, uid: string): UserProfile {
  return {
    uid,
    email: typeof data.email === 'string' ? data.email : '',
    displayName: typeof data.displayName === 'string' ? data.displayName : 'User',
    photoURL: typeof data.photoURL === 'string' ? data.photoURL : '',
    role: data.role === 'admin' ? 'admin' : 'member',
    status: data.status === 'suspended' ? 'suspended' : 'active',
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapDocToCategory(data: Record<string, unknown>, id: string): CategoryRecord {
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    name: typeof data.name === 'string' ? data.name : '',
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapDocToAuditLog(data: Record<string, unknown>, id: string): AdminAuditLog {
  return {
    id,
    actorUid: typeof data.actorUid === 'string' ? data.actorUid : '',
    actorEmail: typeof data.actorEmail === 'string' ? data.actorEmail : '',
    action: data.action as AdminAuditAction,
    targetType: data.targetType as AdminAuditTargetType,
    targetId: typeof data.targetId === 'string' ? data.targetId : '',
    summary: typeof data.summary === 'string' ? data.summary : '',
    createdAt: timestampToIso(data.createdAt),
  };
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const userPath = `users/${user.uid}`;
  let isAdminDocPresent = false;

  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    isAdminDocPresent = adminSnap.exists();
  } catch {
    isAdminDocPresent = false;
  }

  const isBootstrappedAdmin =
    Boolean(user.emailVerified) && user.email === BOOTSTRAPPED_ADMIN_EMAIL;

  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (snap.exists()) {
      const existingProfile = mapDocToUserProfile(
        snap.data() as Record<string, unknown>,
        user.uid,
      );
      if (isBootstrappedAdmin && existingProfile.role !== 'admin') {
        await updateDoc(doc(db, 'users', user.uid), {
          role: 'admin',
          updatedAt: serverTimestamp(),
        });
        return { ...existingProfile, role: 'admin' };
      }
      if (isAdminDocPresent && existingProfile.role !== 'admin') {
        return { ...existingProfile, role: 'admin' };
      }
      return existingProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const email = user.email ?? '';
  const initialRole: UserRole =
    isBootstrappedAdmin || isAdminDocPresent ? 'admin' : 'member';
  const payload = buildValidatedUserProfilePayload({
    uid: user.uid,
    email,
    displayName: user.displayName || email.split('@')[0] || 'User',
    photoURL: user.photoURL ?? '',
    role: initialRole,
    status: 'active',
  });

  try {
    await setDoc(doc(db, 'users', user.uid), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  return {
    ...payload,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function subscribeUserTasks(
  uid: string,
  onData: (tasks: Task[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'tasks'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) =>
        mapDocToTask(docSnap.data() as Record<string, unknown>, docSnap.id),
      );
      items.sort((a, b) => {
        const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
        if (orderDiff !== 0) return orderDiff;
        return b.createdAt.localeCompare(a.createdAt);
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    },
  );
}

export function subscribeSharedTasks(
  email: string,
  onData: (tasks: Task[]) => void,
): Unsubscribe {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, 'tasks'),
    where('collaboratorEmails', 'array-contains', normalizedEmail),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) =>
        mapDocToTask(docSnap.data() as Record<string, unknown>, docSnap.id),
      );
      items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    },
  );
}

export function subscribeUserCategories(
  uid: string,
  onData: (categories: CategoryRecord[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'categories'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) =>
        mapDocToCategory(docSnap.data() as Record<string, unknown>, docSnap.id),
      );
      items.sort((a, b) => a.sortOrder - b.sortOrder);
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'categories');
    },
  );
}

export function subscribeTeamMembers(
  uid: string,
  onData: (members: TeamMember[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'teamMembers'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) =>
        mapDocToTeamMember(docSnap.data() as Record<string, unknown>, docSnap.id),
      );
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'teamMembers');
    },
  );
}

export async function createCloudTeamMember(
  member: Pick<TeamMember, 'id' | 'name' | 'email' | 'role' | 'responsibility'>,
  ownerId: string,
): Promise<void> {
  const payload = buildValidatedTeamMemberPayload(member, ownerId);
  const path = `teamMembers/${payload.id}`;
  try {
    await setDoc(doc(db, 'teamMembers', payload.id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudTeamMember(memberId: string): Promise<void> {
  const path = `teamMembers/${memberId}`;
  try {
    await deleteDoc(doc(db, 'teamMembers', memberId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeTeamMessages(
  uid: string,
  email: string,
  onData: (messages: TeamChatMessage[]) => void,
): Unsubscribe {
  let ownerMsgs: TeamChatMessage[] = [];
  let senderMsgs: TeamChatMessage[] = [];
  let sharedMsgs: TeamChatMessage[] = [];

  const emitMerged = () => {
    const byId = new Map<string, TeamChatMessage>();
    for (const msg of [...ownerMsgs, ...senderMsgs, ...sharedMsgs]) {
      byId.set(msg.id, msg);
    }
    const merged = Array.from(byId.values()).sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    );
    onData(merged);
  };

  const unsubOwner = onSnapshot(
    query(collection(db, 'teamMessages'), where('workspaceOwnerId', '==', uid)),
    (snapshot) => {
      ownerMsgs = snapshot.docs.map((docSnap) =>
        mapDocToTeamMessage(docSnap.data() as Record<string, unknown>, docSnap.id),
      );
      emitMerged();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'teamMessages');
    },
  );

  const unsubSender = onSnapshot(
    query(collection(db, 'teamMessages'), where('senderId', '==', uid)),
    (snapshot) => {
      senderMsgs = snapshot.docs.map((docSnap) =>
        mapDocToTeamMessage(docSnap.data() as Record<string, unknown>, docSnap.id),
      );
      emitMerged();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'teamMessages');
    },
  );

  const normalizedEmail = email.trim().toLowerCase();
  const unsubShared = normalizedEmail
    ? onSnapshot(
        query(
          collection(db, 'teamMessages'),
          where('participantEmails', 'array-contains', normalizedEmail),
        ),
        (snapshot) => {
          sharedMsgs = snapshot.docs.map((docSnap) =>
            mapDocToTeamMessage(docSnap.data() as Record<string, unknown>, docSnap.id),
          );
          emitMerged();
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'teamMessages');
        },
      )
    : () => {};

  return () => {
    unsubOwner();
    unsubSender();
    unsubShared();
  };
}

export async function createCloudChatMessage(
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
): Promise<void> {
  const payload = buildValidatedTeamMessagePayload(message);
  const path = `teamMessages/${payload.id}`;
  try {
    await setDoc(doc(db, 'teamMessages', payload.id), {
      ...payload,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudChatMessage(messageId: string): Promise<void> {
  const path = `teamMessages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'teamMessages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultCategoriesForUser(uid: string): Promise<void> {
  const batch = writeBatch(db);
  TASK_CATEGORIES.forEach((name, idx) => {
    const id = sanitizeFirestoreId(`cat_${uid.slice(0, 12)}_${idx}_${name.toLowerCase()}`);
    const payload = buildValidatedCategoryPayload(id, uid, name, idx);
    batch.set(doc(db, 'categories', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }
}

export async function createCloudTask(
  task: Task,
  ownerId: string,
  ownerEmail: string,
  sortOrder: number,
): Promise<void> {
  const payload = buildValidatedTaskPayload(task, ownerId, ownerEmail, sortOrder);
  const path = `tasks/${payload.id}`;
  try {
    await setDoc(doc(db, 'tasks', payload.id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudTask(
  taskId: string,
  patch: UpdateTaskInput & { recurrenceSpawned?: boolean; sortOrder?: number },
): Promise<void> {
  const updateFields: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.title !== undefined) {
    const title = sanitizeString(patch.title, BLUEPRINT_LIMITS.titleMaxLength);
    if (!title) throw new Error('Task title is required.');
    updateFields.title = title;
  }
  if (patch.notes !== undefined) {
    updateFields.notes = sanitizeString(patch.notes, BLUEPRINT_LIMITS.notesMaxLength);
  }
  if (patch.completed !== undefined) {
    updateFields.completed = Boolean(patch.completed);
    if (patch.completedAt === undefined) {
      updateFields.completedAt = patch.completed ? new Date().toISOString() : '';
    }
  }
  if (patch.completedAt !== undefined) {
    updateFields.completedAt = sanitizeString(
      patch.completedAt ?? '',
      BLUEPRINT_LIMITS.completedAtMaxLength,
    );
  }
  if (patch.archived !== undefined) {
    updateFields.archived = Boolean(patch.archived);
    if (patch.archivedAt === undefined) {
      updateFields.archivedAt = patch.archived ? new Date().toISOString() : '';
    }
  }
  if (patch.archivedAt !== undefined) {
    updateFields.archivedAt = sanitizeString(
      patch.archivedAt ?? '',
      BLUEPRINT_LIMITS.archivedAtMaxLength,
    );
  }
  if (patch.priority !== undefined) {
    updateFields.priority = patch.priority;
  }
  if (patch.category !== undefined) {
    const category = sanitizeString(patch.category, BLUEPRINT_LIMITS.categoryMaxLength);
    if (!category) throw new Error('Category is required.');
    updateFields.category = category;
  }
  if (patch.dueDate !== undefined) {
    updateFields.dueDate = sanitizeDueDate(patch.dueDate);
  }
  if (patch.reminderAt !== undefined) {
    updateFields.reminderAt = sanitizeReminderAt(patch.reminderAt);
  }
  if (patch.repeat !== undefined) {
    updateFields.repeat = patch.repeat;
  }
  if (patch.recurrenceSpawned !== undefined) {
    updateFields.recurrenceSpawned = Boolean(patch.recurrenceSpawned);
  }
  if (patch.sortOrder !== undefined) {
    updateFields.sortOrder = patch.sortOrder;
  }
  if (patch.assigneeId !== undefined) {
    const cleanId = sanitizeString(patch.assigneeId ?? '', BLUEPRINT_LIMITS.idMaxLength);
    updateFields.assigneeId = cleanId && isValidFirestoreId(cleanId) ? cleanId : '';
  }
  if (patch.assigneeName !== undefined) {
    updateFields.assigneeName = sanitizeString(
      patch.assigneeName ?? '',
      BLUEPRINT_LIMITS.assigneeNameMaxLength,
    );
  }
  if (patch.assigneeEmail !== undefined) {
    const rawEmail = sanitizeString(
      patch.assigneeEmail ?? '',
      BLUEPRINT_LIMITS.emailMaxLength,
    ).toLowerCase();
    updateFields.assigneeEmail =
      rawEmail && BLUEPRINT_LIMITS.emailPattern.test(rawEmail) ? rawEmail : '';
  }
  if (patch.responsibility !== undefined) {
    updateFields.responsibility = sanitizeString(
      patch.responsibility ?? '',
      BLUEPRINT_LIMITS.responsibilityMaxLength,
    );
  }
  if (patch.collaboratorEmails !== undefined) {
    updateFields.collaboratorEmails = sanitizeCollaboratorEmails(patch.collaboratorEmails);
  }

  const path = `tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'tasks', taskId), updateFields);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function completeCloudTaskWithRecurrence(
  taskId: string,
  nextOccurrence: Task,
  ownerId: string,
  ownerEmail: string,
  nextSortOrder: number,
): Promise<void> {
  const batch = writeBatch(db);
  const completedAt = new Date().toISOString();
  batch.update(doc(db, 'tasks', taskId), {
    completed: true,
    completedAt,
    recurrenceSpawned: true,
    updatedAt: serverTimestamp(),
  });
  const nextPayload = buildValidatedTaskPayload(
    nextOccurrence,
    ownerId,
    ownerEmail,
    nextSortOrder,
  );
  batch.set(doc(db, 'tasks', nextPayload.id), {
    ...nextPayload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `tasks/${taskId}`);
  }
}

export async function deleteCloudTask(taskId: string): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearCompletedCloudTasks(taskIds: readonly string[]): Promise<void> {
  if (taskIds.length === 0) return;
  const batch = writeBatch(db);
  for (const id of taskIds) {
    batch.delete(doc(db, 'tasks', id));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'tasks');
  }
}

export async function archiveCloudTasks(taskIds: readonly string[]): Promise<void> {
  if (taskIds.length === 0) return;
  const batch = writeBatch(db);
  const archivedAt = new Date().toISOString();
  for (const id of taskIds) {
    batch.update(doc(db, 'tasks', id), {
      archived: true,
      archivedAt,
      completed: true,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'tasks');
  }
}

export async function clearArchivedCloudTasks(taskIds: readonly string[]): Promise<void> {
  if (taskIds.length === 0) return;
  const batch = writeBatch(db);
  for (const id of taskIds) {
    batch.delete(doc(db, 'tasks', id));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'tasks');
  }
}

export async function batchCompleteCloudTasks(
  tasks: readonly Task[],
  ids: readonly string[],
  ownerId: string,
  ownerEmail: string,
  generateNextOccurrenceFn: (task: Task, now?: Date, id?: string) => Task | null,
): Promise<void> {
  const idSet = new Set(ids);
  const targets = tasks.filter((t) => idSet.has(t.id) && !t.completed);
  if (targets.length === 0) return;

  const batch = writeBatch(db);
  let nextSort = tasks.reduce((min, item) => Math.min(min, item.sortOrder ?? 0), 0) - 1;
  const now = new Date();
  const completedAt = now.toISOString();

  targets.forEach((task, idx) => {
    const isOwner = !task.ownerId || task.ownerId === ownerId;
    const repeat = task.repeat ?? 'none';
    if (isOwner && repeat !== 'none' && !task.recurrenceSpawned) {
      const nextOccurrence = generateNextOccurrenceFn(
        task,
        new Date(now.getTime() + idx + 1),
      );
      batch.update(doc(db, 'tasks', task.id), {
        completed: true,
        completedAt,
        recurrenceSpawned: true,
        updatedAt: serverTimestamp(),
      });
      if (nextOccurrence) {
        const nextPayload = buildValidatedTaskPayload(
          nextOccurrence,
          ownerId,
          ownerEmail,
          nextSort,
        );
        nextSort -= 1;
        batch.set(doc(db, 'tasks', nextPayload.id), {
          ...nextPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      batch.update(doc(db, 'tasks', task.id), {
        completed: true,
        completedAt,
        updatedAt: serverTimestamp(),
      });
    }
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'tasks');
  }
}

export async function batchDeleteCloudTasks(taskIds: readonly string[]): Promise<void> {
  if (taskIds.length === 0) return;
  const batch = writeBatch(db);
  for (const id of taskIds) {
    batch.delete(doc(db, 'tasks', id));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'tasks');
  }
}

export async function persistCloudTaskOrder(orderedTasks: readonly Task[]): Promise<void> {
  if (orderedTasks.length === 0) return;
  const batch = writeBatch(db);
  orderedTasks.forEach((task, index) => {
    if (task.sortOrder !== index) {
      batch.update(doc(db, 'tasks', task.id), {
        sortOrder: index,
        updatedAt: serverTimestamp(),
      });
    }
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'tasks');
  }
}

export async function createCloudCategory(
  ownerId: string,
  name: string,
  sortOrder: number,
): Promise<CategoryRecord> {
  const id = sanitizeFirestoreId(`cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const payload = buildValidatedCategoryPayload(id, ownerId, name, sortOrder);
  const path = `categories/${id}`;
  try {
    await setDoc(doc(db, 'categories', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
  const nowIso = new Date().toISOString();
  return {
    ...payload,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function deleteCloudCategoryAndReassignTasks(
  categoryDocId: string,
  categoryName: string,
  tasks: readonly Task[],
  fallbackCategory: string,
): Promise<void> {
  const safeFallback = sanitizeString(fallbackCategory, BLUEPRINT_LIMITS.categoryMaxLength);
  if (!safeFallback) throw new Error('Fallback category is required.');

  const batch = writeBatch(db);
  batch.delete(doc(db, 'categories', categoryDocId));

  for (const task of tasks) {
    if (task.category === categoryName) {
      batch.update(doc(db, 'tasks', task.id), {
        category: safeFallback,
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${categoryDocId}`);
  }
}

export async function importLocalTasksToCloud(
  localTasks: readonly Task[],
  localCategories: readonly string[],
  existingCategoryNames: readonly string[],
  ownerId: string,
  ownerEmail: string,
): Promise<number> {
  const batch = writeBatch(db);
  let importedCount = 0;

  const existingSet = new Set(existingCategoryNames.map((c) => c.toLowerCase()));
  let catOrder = existingCategoryNames.length;
  for (const catName of localCategories) {
    if (!existingSet.has(catName.toLowerCase())) {
      const catId = sanitizeFirestoreId(`cat_${Date.now()}_${catOrder}`);
      const payload = buildValidatedCategoryPayload(catId, ownerId, catName, catOrder);
      batch.set(doc(db, 'categories', catId), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      existingSet.add(catName.toLowerCase());
      catOrder += 1;
    }
  }

  localTasks.forEach((task, index) => {
    const cloudTaskId = sanitizeFirestoreId(
      `imp_${Date.now()}_${index}_${task.id}`,
    );
    const payload = buildValidatedTaskPayload(
      { ...task, id: cloudTaskId },
      ownerId,
      ownerEmail,
      index,
    );
    batch.set(doc(db, 'tasks', cloudTaskId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    importedCount += 1;
  });

  if (importedCount === 0 && catOrder === existingCategoryNames.length) {
    return 0;
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'tasks');
  }
  return importedCount;
}

// --- Admin Subscriptions & Mutations ---

export function subscribeAllUsers(onData: (users: UserProfile[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'users'),
    (snapshot) => {
      const users = snapshot.docs.map((docSnap) =>
        mapDocToUserProfile(docSnap.data() as Record<string, unknown>, docSnap.id),
      );
      users.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(users);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    },
  );
}

export function subscribeAllWorkspaceTasks(onData: (tasks: Task[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'tasks'),
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) =>
        mapDocToTask(docSnap.data() as Record<string, unknown>, docSnap.id),
      );
      items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    },
  );
}

export function subscribeAllWorkspaceCategories(
  onData: (categories: CategoryRecord[]) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, 'categories'),
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) =>
        mapDocToCategory(docSnap.data() as Record<string, unknown>, docSnap.id),
      );
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'categories');
    },
  );
}

export function subscribeAdminLogs(onData: (logs: AdminAuditLog[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'adminLogs'),
    (snapshot) => {
      const logs = snapshot.docs.map((docSnap) =>
        mapDocToAuditLog(docSnap.data() as Record<string, unknown>, docSnap.id),
      );
      logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(logs);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'adminLogs');
    },
  );
}

function createLogId(): string {
  return sanitizeFirestoreId(
    `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  );
}

export async function adminSetUserRole(
  actor: { uid: string; email: string },
  targetUser: UserProfile,
  nextRole: UserRole,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', targetUser.uid), {
    role: nextRole,
    updatedAt: serverTimestamp(),
  });

  if (nextRole === 'admin') {
    batch.set(doc(db, 'admins', targetUser.uid), {
      uid: targetUser.uid,
      email: targetUser.email,
      grantedBy: actor.uid,
      createdAt: serverTimestamp(),
    });
  } else {
    batch.delete(doc(db, 'admins', targetUser.uid));
  }

  const logId = createLogId();
  const logPayload = buildValidatedAuditLogPayload({
    id: logId,
    actorUid: actor.uid,
    actorEmail: actor.email,
    action: nextRole === 'admin' ? 'grant_admin' : 'revoke_admin',
    targetType: 'user',
    targetId: targetUser.uid,
    summary:
      nextRole === 'admin'
        ? `Granted admin role to ${targetUser.email}`
        : `Revoked admin role from ${targetUser.email}`,
  });
  batch.set(doc(db, 'adminLogs', logId), {
    ...logPayload,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${targetUser.uid}`);
  }
}

export async function adminSetUserStatus(
  actor: { uid: string; email: string },
  targetUser: UserProfile,
  nextStatus: UserStatus,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', targetUser.uid), {
    status: nextStatus,
    updatedAt: serverTimestamp(),
  });

  const logId = createLogId();
  const logPayload = buildValidatedAuditLogPayload({
    id: logId,
    actorUid: actor.uid,
    actorEmail: actor.email,
    action: nextStatus === 'suspended' ? 'suspend_user' : 'activate_user',
    targetType: 'user',
    targetId: targetUser.uid,
    summary:
      nextStatus === 'suspended'
        ? `Suspended account ${targetUser.email}`
        : `Reactivated account ${targetUser.email}`,
  });
  batch.set(doc(db, 'adminLogs', logId), {
    ...logPayload,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${targetUser.uid}`);
  }
}

export async function adminToggleWorkspaceTask(
  actor: { uid: string; email: string },
  task: Task,
): Promise<void> {
  const nextCompleted = !task.completed;
  const batch = writeBatch(db);
  batch.update(doc(db, 'tasks', task.id), {
    completed: nextCompleted,
    completedAt: nextCompleted ? new Date().toISOString() : '',
    updatedAt: serverTimestamp(),
  });

  const logId = createLogId();
  const logPayload = buildValidatedAuditLogPayload({
    id: logId,
    actorUid: actor.uid,
    actorEmail: actor.email,
    action: 'admin_update_task',
    targetType: 'task',
    targetId: task.id,
    summary: `Marked "${task.title.slice(0, 80)}" as ${nextCompleted ? 'completed' : 'active'}`,
  });
  batch.set(doc(db, 'adminLogs', logId), {
    ...logPayload,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${task.id}`);
  }
}

export async function adminDeleteWorkspaceTask(
  actor: { uid: string; email: string },
  task: Task,
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'tasks', task.id));

  const logId = createLogId();
  const logPayload = buildValidatedAuditLogPayload({
    id: logId,
    actorUid: actor.uid,
    actorEmail: actor.email,
    action: 'admin_delete_task',
    targetType: 'task',
    targetId: task.id,
    summary: `Deleted task "${task.title.slice(0, 80)}" (${task.ownerEmail ?? 'unknown'})`,
  });
  batch.set(doc(db, 'adminLogs', logId), {
    ...logPayload,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tasks/${task.id}`);
  }
}

export async function adminDeleteWorkspaceCategory(
  actor: { uid: string; email: string },
  category: CategoryRecord,
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'categories', category.id));

  const logId = createLogId();
  const logPayload = buildValidatedAuditLogPayload({
    id: logId,
    actorUid: actor.uid,
    actorEmail: actor.email,
    action: 'admin_delete_category',
    targetType: 'category',
    targetId: category.id,
    summary: `Removed category "${category.name}"`,
  });
  batch.set(doc(db, 'adminLogs', logId), {
    ...logPayload,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${category.id}`);
  }
}
