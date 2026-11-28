export type UserRole = 'admin' | 'member';

export type UserStatus = 'active' | 'suspended';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryRecord {
  id: string;
  ownerId: string;
  name: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type AdminAuditAction =
  | 'grant_admin'
  | 'revoke_admin'
  | 'suspend_user'
  | 'activate_user'
  | 'admin_update_task'
  | 'admin_delete_task'
  | 'admin_delete_category';

export type AdminAuditTargetType = 'user' | 'task' | 'category';

export interface AdminAuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: AdminAuditAction;
  targetType: AdminAuditTargetType;
  targetId: string;
  summary: string;
  createdAt: string;
}

export type WorkspaceSection = 'tasks' | 'archive' | 'analytics' | 'team' | 'chat' | 'admin';
