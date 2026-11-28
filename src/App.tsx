import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { BellRing, CloudUpload, Plus, Undo2, X } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { ArchivePanel } from './components/ArchivePanel';
import { ChatPanel } from './components/ChatPanel';
import { EditTaskModal } from './components/EditTaskModal';
import { EmptyState } from './components/EmptyState';
import { FocusModeView } from './components/FocusModeView';
import { HeaderBar, type BrowserNotificationPermission } from './components/HeaderBar';
import { LandingPage } from './components/LandingPage';
import { ShortcutsModal } from './components/ShortcutsModal';
import { Sidebar } from './components/Sidebar';
import { SummaryStrip } from './components/SummaryStrip';
import { TaskComposer } from './components/TaskComposer';
import { TaskRow } from './components/TaskRow';
import { TaskToolbar } from './components/TaskToolbar';
import { TeamPanel } from './components/TeamPanel';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from './firebase';
import {
  adminDeleteWorkspaceCategory,
  adminDeleteWorkspaceTask,
  adminSetUserRole,
  adminSetUserStatus,
  adminToggleWorkspaceTask,
  archiveCloudTasks,
  batchCompleteCloudTasks,
  batchDeleteCloudTasks,
  clearArchivedCloudTasks,
  clearCompletedCloudTasks,
  completeCloudTaskWithRecurrence,
  createCloudCategory,
  createCloudChatMessage,
  createCloudTask,
  createCloudTeamMember,
  deleteCloudCategoryAndReassignTasks,
  deleteCloudChatMessage,
  deleteCloudTask,
  deleteCloudTeamMember,
  ensureUserProfile,
  importLocalTasksToCloud,
  persistCloudTaskOrder,
  seedDefaultCategoriesForUser,
  subscribeAdminLogs,
  subscribeAllUsers,
  subscribeAllWorkspaceCategories,
  subscribeAllWorkspaceTasks,
  subscribeSharedTasks,
  subscribeTeamMembers,
  subscribeTeamMessages,
  subscribeUserCategories,
  subscribeUserTasks,
  updateCloudTask,
} from './services/firestoreService';
import type {
  AdminAuditLog,
  CategoryRecord,
  UserProfile,
  WorkspaceSection,
} from './types/admin';
import type {
  ChatChannelType,
  CreateTaskInput,
  CreateTeamMemberInput,
  Task,
  TaskCategory,
  TaskFilterState,
  TaskSortOption,
  TaskStatusFilter,
  TeamChatMessage,
  TeamMember,
  UpdateTaskInput,
} from './types/task';
import { resolveShortcutAction } from './utils/keyboardShortcuts';
import {
  getSeedChatMessages,
  getSeedTasks,
  getTodayIsoDate,
  loadCategories,
  loadChatMessages,
  loadNotificationsEnabled,
  loadNotifiedReminderKeys,
  loadRecentSearches,
  loadSidebarCollapsed,
  loadSidebarCollapsedSections,
  loadSoundEnabled,
  loadTasks,
  loadTeamMembers,
  loadTheme,
  saveCategories,
  saveChatMessages,
  saveNotificationsEnabled,
  saveNotifiedReminderKeys,
  saveRecentSearches,
  saveSidebarCollapsed,
  saveSidebarCollapsedSections,
  saveSoundEnabled,
  saveTasks,
  saveTeamMembers,
  saveTheme,
  type SidebarCollapsedSections,
  type SidebarSectionKey,
  type ThemeMode,
} from './utils/storage';
import {
  playBoardSoundEffect,
  resolveToggleSoundEvent,
} from './utils/soundEffects';
import {
  addTask,
  archiveCompletedTasks,
  archiveTask,
  batchArchiveTasks,
  batchCompleteTasks,
  batchDeleteTasks,
  buildReminderNotificationOptions,
  buildTaskTeamPersona,
  clearArchivedTasks,
  clearCompletedTasks,
  computeCategoryFilteredStats,
  computeTaskStats,
  countMessagesByTask,
  createChatMessageRecord,
  createTask,
  createTeamMemberRecord,
  deleteTask,
  filterAndSortTasks,
  findDueRemindersToNotify,
  findNextReminderDelayMs,
  generateNextOccurrence,
  getActiveTasksForFocus,
  getArchivedTasks,
  getBoardTasks,
  getLatestMessageByTask,
  getNextActiveTaskId,
  getReminderNotificationKey,
  moveTaskByOffset,
  recordRecentSearch,
  removeCategoryAndReassignTasks,
  removeRecentSearch,
  reorderTasks,
  resolveFocusTask,
  restoreArchivedTask,
  TASK_CATEGORIES,
  toggleTaskCompletion,
  updateTask,
  validateCategoryName,
  validateChatMessageBody,
  validateTeamMemberInput,
} from './utils/taskLogic';

const DEFAULT_FILTERS: TaskFilterState = {
  status: 'all',
  category: 'All',
  priority: 'All',
  assigneeId: 'All',
  query: '',
  sortBy: 'manual',
};

export default function App() {
  // Local workspace state (used when signed out)
  const [localTasks, setLocalTasks] = useState<Task[]>(() => loadTasks());
  const [localCategories, setLocalCategories] = useState<string[]>(() => loadCategories());
  const [localTeamMembers, setLocalTeamMembers] = useState<TeamMember[]>(() =>
    loadTeamMembers(),
  );
  const [localChatMessages, setLocalChatMessages] = useState<TeamChatMessage[]>(() =>
    loadChatMessages(),
  );

  // Firebase Auth & Cloud Firestore state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudTasks, setCloudTasks] = useState<Task[]>([]);
  const [cloudSharedTasks, setCloudSharedTasks] = useState<Task[]>([]);
  const [cloudCategoryRecords, setCloudCategoryRecords] = useState<CategoryRecord[]>([]);
  const [cloudTeamMembers, setCloudTeamMembers] = useState<TeamMember[]>([]);
  const [cloudChatMessages, setCloudChatMessages] = useState<TeamChatMessage[]>([]);
  const [cloudTasksLoaded, setCloudTasksLoaded] = useState<boolean>(false);
  const [importingLocal, setImportingLocal] = useState<boolean>(false);

  // Admin panel live subscriptions
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [adminTasks, setAdminTasks] = useState<Task[]>([]);
  const [adminCategories, setAdminCategories] = useState<CategoryRecord[]>([]);
  const [adminLogs, setAdminLogs] = useState<AdminAuditLog[]>([]);

  // Landing vs Workspace navigation & shared UI state
  const [showLanding, setShowLanding] = useState<boolean>(true);
  const [focusModeActive, setFocusModeActive] = useState<boolean>(false);
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null);
  const [chatChannel, setChatChannel] = useState<ChatChannelType>('all');
  const [chatTaskId, setChatTaskId] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    loadSidebarCollapsed(),
  );
  const [collapsedSections, setCollapsedSections] = useState<SidebarCollapsedSections>(() =>
    loadSidebarCollapsedSections(),
  );
  const [notificationPermission, setNotificationPermission] =
    useState<BrowserNotificationPermission>(() => {
      if (typeof window === 'undefined' || typeof Notification === 'undefined') {
        return 'unsupported';
      }
      return Notification.permission;
    });
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() =>
    loadNotificationsEnabled(),
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    loadSoundEnabled(),
  );
  const [activeReminderAlert, setActiveReminderAlert] = useState<Task | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    loadRecentSearches(),
  );
  const [composerOpen, setComposerOpen] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('tasks');
  const [filters, setFilters] = useState<TaskFilterState>(DEFAULT_FILTERS);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [recentlyDeleted, setRecentlyDeleted] = useState<{
    task: Task;
    index: number;
  } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dropTargetTaskId, setDropTargetTaskId] = useState<string | null>(null);
  const [bulkMode, setBulkMode] = useState<boolean>(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [newlyAddedTaskIds, setNewlyAddedTaskIds] = useState<string[]>([]);
  const [now, setNow] = useState<Date>(() => new Date());

  const composerInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const seededUserCatsRef = useRef<string | null>(null);
  const notifiedKeysRef = useRef<Set<string>>(new Set(loadNotifiedReminderKeys()));
  const newlyAddedTimersRef = useRef<number[]>([]);
  const todayIsoDate = getTodayIsoDate(now);

  const isCloudMode = Boolean(firebaseUser && userProfile);
  const isAdmin = Boolean(
    userProfile &&
      (userProfile.role === 'admin' ||
        (firebaseUser?.email === BOOTSTRAPPED_ADMIN_EMAIL &&
          firebaseUser?.emailVerified)),
  );
  const isSuspended = userProfile?.status === 'suspended';

  const tasks = useMemo(() => {
    if (!isCloudMode) return localTasks;
    if (cloudSharedTasks.length === 0) return cloudTasks;
    const seen = new Set(cloudTasks.map((t) => t.id));
    return [...cloudTasks, ...cloudSharedTasks.filter((t) => !seen.has(t.id))];
  }, [isCloudMode, localTasks, cloudTasks, cloudSharedTasks]);

  const boardTasks = useMemo(() => getBoardTasks(tasks), [tasks]);
  const archivedTasks = useMemo(() => getArchivedTasks(tasks), [tasks]);

  const teamMembers = isCloudMode ? cloudTeamMembers : localTeamMembers;

  const categories = useMemo(() => {
    if (!isCloudMode) return localCategories;
    const names = cloudCategoryRecords.map((c) => c.name);
    return names.length > 0 ? names : [...TASK_CATEGORIES];
  }, [isCloudMode, localCategories, cloudCategoryRecords]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    const validIds = new Set(boardTasks.map((t) => t.id));
    setSelectedTaskIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [boardTasks]);

  useEffect(() => {
    return () => {
      for (const timerId of newlyAddedTimersRef.current) {
        window.clearTimeout(timerId);
      }
      newlyAddedTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    saveTasks(localTasks);
  }, [localTasks]);

  useEffect(() => {
    saveCategories(localCategories);
  }, [localCategories]);

  useEffect(() => {
    saveTeamMembers(localTeamMembers);
  }, [localTeamMembers]);

  useEffect(() => {
    saveChatMessages(localChatMessages);
  }, [localChatMessages]);

  useEffect(() => {
    saveSidebarCollapsed(sidebarCollapsed);
  }, [sidebarCollapsed]);

  useEffect(() => {
    saveSidebarCollapsedSections(collapsedSections);
  }, [collapsedSections]);

  useEffect(() => {
    saveNotificationsEnabled(notificationsEnabled);
  }, [notificationsEnabled]);

  useEffect(() => {
    saveSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    saveRecentSearches(recentSearches);
  }, [recentSearches]);

  // Browser Notification API scheduler: works on active and background tabs via timeout + interval + visibility/focus checks
  useEffect(() => {
    let timeoutId: number | undefined;

    const checkAndFireDueReminders = () => {
      const current = new Date();
      const dueTasks = findDueRemindersToNotify(tasks, current, notifiedKeysRef.current);

      if (dueTasks.length > 0) {
        const canSendDesktop =
          typeof window !== 'undefined' &&
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted' &&
          notificationsEnabled;

        for (const task of dueTasks) {
          if (!task.reminderAt) continue;
          const key = getReminderNotificationKey(task.id, task.reminderAt);
          notifiedKeysRef.current.add(key);

          setActiveReminderAlert(task);

          if (canSendDesktop) {
            try {
              const { title, body, tag } = buildReminderNotificationOptions(task);
              const notification = new Notification(title, {
                body,
                tag,
                requireInteraction: false,
              });
              notification.onclick = () => {
                window.focus();
                setShowLanding(false);
                setActiveSection('tasks');
                setEditingTask(task);
                notification.close();
              };
            } catch {
              // Ignore environments where Notification constructor throws
            }
          }
        }

        saveNotifiedReminderKeys(Array.from(notifiedKeysRef.current));
      }

      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
        timeoutId = undefined;
      }
      const nextDelay = findNextReminderDelayMs(tasks, current, notifiedKeysRef.current);
      if (nextDelay !== null) {
        timeoutId = window.setTimeout(() => {
          setNow(new Date());
          checkAndFireDueReminders();
        }, Math.max(250, nextDelay + 100));
      }
    };

    checkAndFireDueReminders();

    const intervalId = window.setInterval(checkAndFireDueReminders, 15000);
    const handleVisibilityOrFocus = () => {
      if (typeof Notification !== 'undefined') {
        setNotificationPermission(Notification.permission);
      }
      if (document.visibilityState === 'visible') {
        setNow(new Date());
      }
      checkAndFireDueReminders();
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [tasks, notificationsEnabled, notificationPermission]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        setCloudTasks([]);
        setCloudSharedTasks([]);
        setCloudCategoryRecords([]);
        setCloudTeamMembers([]);
        setCloudChatMessages([]);
        setCloudTasksLoaded(false);
        setAdminUsers([]);
        setAdminTasks([]);
        setAdminCategories([]);
        setAdminLogs([]);
        seededUserCatsRef.current = null;
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      setAuthError(null);
      try {
        const profile = await ensureUserProfile(user);
        setUserProfile(profile);
        setShowLanding(false);
      } catch (error) {
        setAuthError(
          error instanceof Error ? error.message : 'Unable to verify user profile.',
        );
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // User tasks, shared collaborator tasks, categories & team real-time subscriptions
  useEffect(() => {
    if (!firebaseUser || !userProfile) return;

    const unsubTasks = subscribeUserTasks(firebaseUser.uid, (nextTasks) => {
      setCloudTasks(nextTasks);
      setCloudTasksLoaded(true);
    });

    const unsubSharedTasks = subscribeSharedTasks(
      firebaseUser.email ?? userProfile.email,
      setCloudSharedTasks,
    );

    const unsubCategories = subscribeUserCategories(firebaseUser.uid, (nextCats) => {
      setCloudCategoryRecords(nextCats);
      if (nextCats.length === 0 && seededUserCatsRef.current !== firebaseUser.uid) {
        seededUserCatsRef.current = firebaseUser.uid;
        void seedDefaultCategoriesForUser(firebaseUser.uid);
      }
    });

    const unsubTeam = subscribeTeamMembers(firebaseUser.uid, setCloudTeamMembers);

    const unsubChat = subscribeTeamMessages(
      firebaseUser.uid,
      firebaseUser.email ?? userProfile.email,
      setCloudChatMessages,
    );

    return () => {
      unsubTasks();
      unsubSharedTasks();
      unsubCategories();
      unsubTeam();
      unsubChat();
    };
  }, [firebaseUser, userProfile]);

  // Admin panel real-time subscriptions (only when verified admin visits Admin Panel)
  useEffect(() => {
    if (!firebaseUser || !userProfile || !isAdmin || activeSection !== 'admin' || showLanding) {
      return;
    }

    const unsubUsers = subscribeAllUsers(setAdminUsers);
    const unsubTasks = subscribeAllWorkspaceTasks(setAdminTasks);
    const unsubCats = subscribeAllWorkspaceCategories(setAdminCategories);
    const unsubLogs = subscribeAdminLogs(setAdminLogs);

    return () => {
      unsubUsers();
      unsubTasks();
      unsubCats();
      unsubLogs();
    };
  }, [firebaseUser, userProfile, isAdmin, activeSection, showLanding]);

  // Global keyboard shortcuts (active only inside Task Workspace)
  useEffect(() => {
    if (showLanding || focusModeActive) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isModalOpen =
        Boolean(editingTask) || shortcutsOpen || mobileMenuOpen || activeSection !== 'tasks';
      const action = resolveShortcutAction(
        {
          key: event.key,
          ctrlKey: event.ctrlKey,
          metaKey: event.metaKey,
          altKey: event.altKey,
          shiftKey: event.shiftKey,
          isComposing: event.isComposing,
          targetTagName: target?.tagName,
          targetIsContentEditable: target?.isContentEditable,
        },
        isModalOpen,
      );

      if (!action) return;

      if (action === 'focus-quick-add') {
        event.preventDefault();
        setComposerOpen(true);
        setTimeout(() => {
          composerInputRef.current?.focus();
          composerInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 0);
      } else if (action === 'toggle-focus') {
        event.preventDefault();
        const activeList = getActiveTasksForFocus(boardTasks);
        if (activeList.length > 0) {
          setFocusedTaskId(activeList[0].id);
          setFocusModeActive(true);
        }
      } else if (action === 'focus-search') {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (action === 'open-help') {
        event.preventDefault();
        setShortcutsOpen(true);
      } else if (action === 'close-or-blur') {
        if (shortcutsOpen) {
          setShortcutsOpen(false);
        } else if (mobileMenuOpen) {
          setMobileMenuOpen(false);
        } else if (target && typeof target.blur === 'function') {
          target.blur();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingTask, shortcutsOpen, mobileMenuOpen, activeSection, showLanding, focusModeActive, boardTasks]);

  const stats = useMemo(() => computeTaskStats(boardTasks), [boardTasks]);
  const categoryStats = useMemo(
    () => computeCategoryFilteredStats(boardTasks, filters.category),
    [boardTasks, filters.category],
  );
  const visibleTasks = useMemo(
    () => filterAndSortTasks(boardTasks, filters),
    [boardTasks, filters],
  );
  const chatMessages = isCloudMode ? cloudChatMessages : localChatMessages;
  const chatCountsByTask = useMemo(
    () => countMessagesByTask(chatMessages),
    [chatMessages],
  );
  const latestChatByTask = useMemo(
    () => getLatestMessageByTask(chatMessages),
    [chatMessages],
  );
  const activeFocusTasks = useMemo(
    () => getActiveTasksForFocus(boardTasks),
    [boardTasks],
  );
  const focusedTask = useMemo(
    () => (focusModeActive ? resolveFocusTask(boardTasks, focusedTaskId) : null),
    [focusModeActive, boardTasks, focusedTaskId],
  );
  const currentFocusIndex = focusedTask
    ? activeFocusTasks.findIndex((t) => t.id === focusedTask.id)
    : -1;

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setShowLanding(false);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setFocusModeActive(false);
    setFocusedTaskId(null);
    setActiveSection('tasks');
    setShowLanding(true);
  };

  const handleImportLocal = async () => {
    if (!firebaseUser || !firebaseUser.email) return;
    setImportingLocal(true);
    try {
      await importLocalTasksToCloud(
        localTasks,
        localCategories,
        categories,
        firebaseUser.uid,
        firebaseUser.email,
      );
    } finally {
      setImportingLocal(false);
    }
  };

  const handleAddTask = (input: CreateTaskInput) => {
    if (isSuspended) return;
    const newTask = createTask(input);
    setRecentlyDeleted(null);
    playBoardSoundEffect('add', soundEnabled);
    setNewlyAddedTaskIds((prev) =>
      prev.includes(newTask.id) ? prev : [...prev, newTask.id],
    );
    const timerId = window.setTimeout(() => {
      setNewlyAddedTaskIds((prev) => prev.filter((id) => id !== newTask.id));
      newlyAddedTimersRef.current = newlyAddedTimersRef.current.filter(
        (id) => id !== timerId,
      );
    }, 1200);
    newlyAddedTimersRef.current.push(timerId);

    if (isCloudMode && firebaseUser && firebaseUser.email) {
      const minOrder = cloudTasks.reduce(
        (min, item) => Math.min(min, item.sortOrder ?? 0),
        0,
      );
      void createCloudTask(newTask, firebaseUser.uid, firebaseUser.email, minOrder - 1);
      return;
    }

    setLocalTasks((prev) => addTask(prev, newTask));
  };

  const handleToggleComplete = (id: string) => {
    if (isSuspended) return;
    const target = tasks.find((t) => t.id === id);
    if (target) {
      playBoardSoundEffect(resolveToggleSoundEvent(!target.completed), soundEnabled);
    }

    if (isCloudMode && firebaseUser && firebaseUser.email) {
      if (!target) return;
      const nextCompleted = !target.completed;
      const repeat = target.repeat ?? 'none';
      const isTaskOwner = !target.ownerId || target.ownerId === firebaseUser.uid;

      if (isTaskOwner && nextCompleted && repeat !== 'none' && !target.recurrenceSpawned) {
        const nextOccurrence = generateNextOccurrence(target);
        if (nextOccurrence) {
          const minOrder = cloudTasks.reduce(
            (min, item) => Math.min(min, item.sortOrder ?? 0),
            0,
          );
          void completeCloudTaskWithRecurrence(
            id,
            nextOccurrence,
            firebaseUser.uid,
            firebaseUser.email,
            minOrder - 1,
          );
          return;
        }
      }
      void updateCloudTask(id, {
        completed: nextCompleted,
        completedAt: nextCompleted ? new Date().toISOString() : '',
        recurrenceSpawned: nextCompleted ? target.recurrenceSpawned : false,
      });
      return;
    }

    setLocalTasks((prev) => toggleTaskCompletion(prev, id));
  };

  const handleSaveEdit = (id: string, patch: UpdateTaskInput) => {
    if (isSuspended) return;
    if (isCloudMode && firebaseUser) {
      const existing = tasks.find((t) => t.id === id);
      const isTaskOwner =
        !existing?.ownerId || existing.ownerId === firebaseUser.uid || isAdmin;
      if (!isTaskOwner) {
        if (patch.completed !== undefined) {
          void updateCloudTask(id, {
            completed: patch.completed,
            completedAt: patch.completed ? new Date().toISOString() : '',
            ...(patch.completed === false ? { recurrenceSpawned: false } : {}),
          });
        }
        return;
      }
      const resetSpawned =
        patch.completed === false ||
        (patch.repeat !== undefined && existing && patch.repeat !== existing.repeat);
      void updateCloudTask(id, {
        ...patch,
        ...(resetSpawned ? { recurrenceSpawned: false } : {}),
      });
      return;
    }

    setLocalTasks((prev) => updateTask(prev, id, patch));
  };

  const handleDeleteTask = (taskToDelete: Task) => {
    if (isSuspended) return;
    const index = tasks.findIndex((t) => t.id === taskToDelete.id);
    setRecentlyDeleted({ task: taskToDelete, index: Math.max(0, index) });

    if (isCloudMode) {
      void deleteCloudTask(taskToDelete.id);
      return;
    }

    setLocalTasks((prev) => deleteTask(prev, taskToDelete.id));
  };

  const handleUndoDelete = () => {
    if (!recentlyDeleted) return;
    if (isCloudMode && firebaseUser && firebaseUser.email) {
      void createCloudTask(
        recentlyDeleted.task,
        firebaseUser.uid,
        firebaseUser.email,
        recentlyDeleted.task.sortOrder ?? recentlyDeleted.index,
      );
      setRecentlyDeleted(null);
      return;
    }

    setLocalTasks((prev) => {
      const next = [...prev];
      const insertAt = Math.min(recentlyDeleted.index, next.length);
      next.splice(insertAt, 0, recentlyDeleted.task);
      return next;
    });
    setRecentlyDeleted(null);
  };

  const handleClearCompleted = () => {
    if (isSuspended) return;
    setRecentlyDeleted(null);
    if (isCloudMode) {
      const completedIds = cloudTasks
        .filter((t) => !t.archived && t.completed)
        .map((t) => t.id);
      void clearCompletedCloudTasks(completedIds);
      return;
    }
    setLocalTasks((prev) => clearCompletedTasks(prev));
  };

  const handleArchiveTask = (taskId: string) => {
    if (isSuspended) return;
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    playBoardSoundEffect('toggle-complete', soundEnabled);
    const nowIso = new Date().toISOString();
    if (isCloudMode) {
      void updateCloudTask(taskId, {
        completed: true,
        completedAt: target.completedAt ?? nowIso,
        archived: true,
        archivedAt: nowIso,
      });
      return;
    }
    setLocalTasks((prev) => archiveTask(prev, taskId));
  };

  const handleArchiveCompleted = () => {
    if (isSuspended) return;
    const completedBoardTasks = boardTasks.filter((t) => t.completed);
    if (completedBoardTasks.length === 0) return;
    playBoardSoundEffect('toggle-complete', soundEnabled);
    if (isCloudMode) {
      const cloudCompletedIds = cloudTasks
        .filter((t) => !t.archived && t.completed)
        .map((t) => t.id);
      void archiveCloudTasks(cloudCompletedIds);
    } else {
      setLocalTasks((prev) => archiveCompletedTasks(prev));
    }
    setSelectedTaskIds([]);
    setBulkMode(false);
  };

  const handleRestoreTask = (taskId: string) => {
    if (isSuspended) return;
    playBoardSoundEffect('pin', soundEnabled);
    if (isCloudMode) {
      void updateCloudTask(taskId, {
        archived: false,
        archivedAt: '',
      });
      return;
    }
    setLocalTasks((prev) => restoreArchivedTask(prev, taskId));
  };

  const handleClearArchive = () => {
    if (isSuspended) return;
    setRecentlyDeleted(null);
    if (isCloudMode) {
      const archivedIds = cloudTasks
        .filter((t) => Boolean(t.archived))
        .map((t) => t.id);
      void clearArchivedCloudTasks(archivedIds);
      return;
    }
    setLocalTasks((prev) => clearArchivedTasks(prev));
  };

  const handleResetSampleData = () => {
    if (isCloudMode) return;
    setLocalTasks(getSeedTasks());
    setLocalCategories([...TASK_CATEGORIES]);
    setLocalChatMessages(getSeedChatMessages());
    setFilters(DEFAULT_FILTERS);
    setRecentlyDeleted(null);
    setFocusModeActive(false);
    setFocusedTaskId(null);
  };

  const handleAddCategory = (rawName: string): { ok: boolean; error?: string } => {
    if (isSuspended) {
      return { ok: false, error: 'Account is suspended.' };
    }
    const validation = validateCategoryName(rawName, categories);
    if (!validation.valid) {
      return { ok: false, error: validation.error ?? 'Invalid category name.' };
    }
    if (isCloudMode && firebaseUser) {
      void createCloudCategory(
        firebaseUser.uid,
        validation.normalizedName,
        cloudCategoryRecords.length,
      );
      return { ok: true };
    }
    setLocalCategories((prev) => [...prev, validation.normalizedName]);
    return { ok: true };
  };

  const handleRemoveCategory = (categoryName: string) => {
    if (isSuspended || categories.length <= 1) return;

    if (filters.category === categoryName) {
      setFilters((prev) => ({ ...prev, category: 'All' }));
    }

    if (isCloudMode) {
      const targetRecord = cloudCategoryRecords.find((c) => c.name === categoryName);
      const remaining = categories.filter((c) => c !== categoryName);
      const fallbackCategory = remaining[0];
      if (!targetRecord || !fallbackCategory) return;
      void deleteCloudCategoryAndReassignTasks(
        targetRecord.id,
        categoryName,
        cloudTasks,
        fallbackCategory,
      );
      return;
    }

    const result = removeCategoryAndReassignTasks(
      localCategories,
      localTasks,
      categoryName,
    );
    if (result.removed) {
      setLocalCategories(result.categories);
      setLocalTasks(result.tasks);
    }
  };

  const handleToggleBulkMode = () => {
    setBulkMode((prev) => {
      if (prev) {
        setSelectedTaskIds([]);
      }
      return !prev;
    });
  };

  const handleToggleTaskSelect = (id: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const visibleSelectedCount = useMemo(() => {
    const selectedSet = new Set(selectedTaskIds);
    return visibleTasks.filter((t) => selectedSet.has(t.id)).length;
  }, [visibleTasks, selectedTaskIds]);

  const allVisibleSelected =
    visibleTasks.length > 0 && visibleSelectedCount === visibleTasks.length;

  const handleToggleSelectAllVisible = () => {
    const visibleIds = visibleTasks.map((t) => t.id);
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleIds);
      setSelectedTaskIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedTaskIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBatchComplete = () => {
    if (isSuspended || selectedTaskIds.length === 0) return;
    if (isCloudMode && firebaseUser && firebaseUser.email) {
      void batchCompleteCloudTasks(
        cloudTasks,
        selectedTaskIds,
        firebaseUser.uid,
        firebaseUser.email,
        generateNextOccurrence,
      );
    } else {
      setLocalTasks((prev) => batchCompleteTasks(prev, selectedTaskIds));
    }
    setSelectedTaskIds([]);
    setBulkMode(false);
  };

  const handleBatchArchive = () => {
    if (isSuspended || selectedTaskIds.length === 0) return;
    const archiveIds = boardTasks
      .filter((t) => selectedTaskIds.includes(t.id) && t.completed)
      .map((t) => t.id);
    if (archiveIds.length === 0) return;
    playBoardSoundEffect('toggle-complete', soundEnabled);
    if (isCloudMode) {
      const cloudArchiveIds = cloudTasks
        .filter((t) => !t.archived && t.completed && selectedTaskIds.includes(t.id))
        .map((t) => t.id);
      void archiveCloudTasks(cloudArchiveIds);
    } else {
      setLocalTasks((prev) => batchArchiveTasks(prev, archiveIds));
    }
    setSelectedTaskIds([]);
    setBulkMode(false);
  };

  const handleBatchDelete = () => {
    if (isSuspended || selectedTaskIds.length === 0) return;
    setRecentlyDeleted(null);
    if (isCloudMode) {
      void batchDeleteCloudTasks(selectedTaskIds);
    } else {
      setLocalTasks((prev) => batchDeleteTasks(prev, selectedTaskIds));
    }
    setSelectedTaskIds([]);
    setBulkMode(false);
  };

  const handleToggleTheme = () => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  };

  const handleCommitSearch = useCallback((query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => recordRecentSearch(prev, trimmed));
  }, []);

  const handleRemoveRecentSearch = useCallback((query: string) => {
    setRecentSearches((prev) => removeRecentSearch(prev, query));
  }, []);

  const handleClearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, []);

  const handleToggleSectionCollapsed = useCallback((section: SidebarSectionKey) => {
    setCollapsedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  }, []);

  const handleToggleNotifications = useCallback(async () => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      setNotificationPermission('unsupported');
      return;
    }
    if (Notification.permission === 'default') {
      try {
        const permission = await Notification.requestPermission();
        setNotificationPermission(permission);
        if (permission === 'granted') {
          setNotificationsEnabled(true);
        }
      } catch {
        setNotificationPermission(Notification.permission);
      }
      return;
    }
    if (Notification.permission === 'denied') {
      setNotificationPermission('denied');
      setAuthError(
        'Browser notifications are blocked for this site. Allow notifications in your browser settings to receive desktop reminder alerts.',
      );
      return;
    }
    setNotificationPermission('granted');
    setNotificationsEnabled((prev) => !prev);
  }, []);

  const handleAddTeamMember = async (
    input: CreateTeamMemberInput,
  ): Promise<{ ok: boolean; error?: string }> => {
    if (isSuspended) {
      return { ok: false, error: 'Account is suspended.' };
    }
    const validation = validateTeamMemberInput(input, teamMembers);
    if (!validation.valid) {
      return { ok: false, error: validation.error ?? 'Invalid team member details.' };
    }
    const record = createTeamMemberRecord(validation.normalized, teamMembers);
    if (isCloudMode && firebaseUser) {
      await createCloudTeamMember(record, firebaseUser.uid);
      return { ok: true };
    }
    setLocalTeamMembers((prev) => [...prev, record]);
    return { ok: true };
  };

  const handleRemoveTeamMember = (memberId: string) => {
    if (isSuspended) return;
    if (filters.assigneeId === memberId) {
      setFilters((prev) => ({ ...prev, assigneeId: 'All' }));
    }
    if (isCloudMode) {
      void deleteCloudTeamMember(memberId);
      return;
    }
    setLocalTeamMembers((prev) => prev.filter((member) => member.id !== memberId));
  };

  const handleViewMemberTasks = (memberId: string) => {
    setFilters((prev) => ({ ...prev, assigneeId: memberId }));
    setActiveSection('tasks');
  };

  const handleEnterFocusMode = (taskId?: string) => {
    const targetId = taskId ?? activeFocusTasks[0]?.id ?? null;
    if (!targetId) return;
    setMobileMenuOpen(false);
    setComposerOpen(false);
    setFocusedTaskId(targetId);
    setFocusModeActive(true);
  };

  const handleExitFocusMode = () => {
    setFocusModeActive(false);
    setFocusedTaskId(null);
  };

  const handleStepFocusTask = (direction: -1 | 1) => {
    const currentId = focusedTask?.id ?? focusedTaskId;
    const nextId = getNextActiveTaskId(boardTasks, currentId, direction);
    setFocusedTaskId(nextId);
  };

  const handleFocusCompleteTask = (taskId: string) => {
    if (isSuspended) return;
    const remainingActive = boardTasks.filter((t) => !t.completed && t.id !== taskId);
    const nextId = getNextActiveTaskId(remainingActive, null, 1);
    handleToggleComplete(taskId);
    setFocusedTaskId(nextId);
  };

  const handleOpenTaskChat = (taskId: string) => {
    setFocusModeActive(false);
    setChatChannel('task');
    setChatTaskId(taskId);
    setActiveSection('chat');
  };

  const handleSelectChatChannel = (channel: ChatChannelType, taskId?: string | null) => {
    setChatChannel(channel);
    if (channel === 'task') {
      setChatTaskId(taskId ?? tasks[0]?.id ?? null);
    } else {
      setChatTaskId(null);
    }
  };

  const handleSendChatMessage = async (
    channelType: ChatChannelType,
    task: Task | null,
    body: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    if (isSuspended) {
      return { ok: false, error: 'Account is suspended.' };
    }
    const senderId = firebaseUser?.uid ?? 'local_user';
    const senderName =
      userProfile?.displayName || firebaseUser?.displayName || 'Workspace Member';
    const senderEmail =
      userProfile?.email || firebaseUser?.email || 'you@docket.local';
    const workspaceOwnerId =
      channelType === 'task' && task?.ownerId
        ? task.ownerId
        : (firebaseUser?.uid ?? 'local_workspace');
    const participantEmails =
      channelType === 'task' ? (task?.collaboratorEmails ?? []) : [];

    const record = createChatMessageRecord({
      workspaceOwnerId,
      senderId,
      senderName,
      senderEmail,
      channelType,
      taskId: channelType === 'task' ? (task?.id ?? null) : null,
      taskTitle: channelType === 'task' ? (task?.title ?? null) : null,
      body,
      participantEmails,
    });

    if (isCloudMode && firebaseUser) {
      await createCloudChatMessage(record);
      return { ok: true };
    }

    setLocalChatMessages((prev) => [...prev, record]);
    return { ok: true };
  };

  const handleDeleteChatMessage = (messageId: string) => {
    if (isSuspended) return;
    if (isCloudMode) {
      void deleteCloudChatMessage(messageId);
      return;
    }
    setLocalChatMessages((prev) => prev.filter((msg) => msg.id !== messageId));
  };

  const handleQuickAssignTask = (taskId: string, memberId: string) => {
    if (isSuspended) return;
    const member = teamMembers.find((m) => m.id === memberId) ?? null;
    const existing = tasks.find((t) => t.id === taskId);
    handleSaveEdit(taskId, {
      assigneeId: member ? member.id : null,
      assigneeName: member ? member.name : null,
      assigneeEmail: member ? member.email : null,
      responsibility:
        member && !existing?.responsibility
          ? member.responsibility
          : existing?.responsibility ?? null,
    });
  };

  const handlePostTaskTeamCheckin = async (
    task: Task,
    rawBody: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    if (isSuspended) {
      return { ok: false, error: 'Account is suspended.' };
    }
    const validation = validateChatMessageBody(rawBody);
    if (!validation.valid) {
      return { ok: false, error: validation.error ?? 'Message cannot be empty.' };
    }

    const persona = buildTaskTeamPersona(task, latestChatByTask[task.id] ?? null);
    const senderId = firebaseUser?.uid ?? 'local_user';
    const senderEmail =
      userProfile?.email || firebaseUser?.email || 'you@docket.local';
    const workspaceOwnerId = firebaseUser?.uid ?? 'local_workspace';

    const record = createChatMessageRecord({
      workspaceOwnerId,
      senderId,
      senderName: persona.senderLabel,
      senderEmail,
      channelType: 'all',
      body: validation.normalizedBody,
    });

    if (isCloudMode && firebaseUser) {
      await createCloudChatMessage(record);
      return { ok: true };
    }

    setLocalChatMessages((prev) => [...prev, record]);
    return { ok: true };
  };

  const applyOrderedList = (reordered: Task[]) => {
    if (isCloudMode && firebaseUser) {
      const owned = reordered.filter(
        (t) => !t.ownerId || t.ownerId === firebaseUser.uid,
      );
      setCloudTasks(owned);
      void persistCloudTaskOrder(owned);
    } else {
      setLocalTasks(reordered);
    }
  };

  const handleReorderDrop = (targetId: string) => {
    if (!draggedTaskId || draggedTaskId === targetId || isSuspended) {
      setDraggedTaskId(null);
      setDropTargetTaskId(null);
      return;
    }
    const reordered = (() => {
      if (filters.sortBy !== 'manual') {
        const visibleOrderIds = new Set(visibleTasks.map((t) => t.id));
        const rebased = [
          ...visibleTasks,
          ...tasks.filter((t) => !visibleOrderIds.has(t.id)),
        ];
        return reorderTasks(rebased, draggedTaskId, targetId);
      }
      return reorderTasks(tasks, draggedTaskId, targetId);
    })();

    applyOrderedList(reordered);
    playBoardSoundEffect('pin', soundEnabled);
    if (filters.sortBy !== 'manual') {
      setFilters((prev) => ({ ...prev, sortBy: 'manual' }));
    }
    setDraggedTaskId(null);
    setDropTargetTaskId(null);
  };

  const handleMoveByOffset = (id: string, offset: -1 | 1) => {
    if (isSuspended) return;
    const visibleIds = visibleTasks.map((t) => t.id);
    const reordered = (() => {
      if (filters.sortBy !== 'manual') {
        const visibleOrderIds = new Set(visibleIds);
        const rebased = [
          ...visibleTasks,
          ...tasks.filter((t) => !visibleOrderIds.has(t.id)),
        ];
        return moveTaskByOffset(rebased, id, offset, visibleIds);
      }
      return moveTaskByOffset(tasks, id, offset, visibleIds);
    })();

    applyOrderedList(reordered);
    playBoardSoundEffect('pin', soundEnabled);
    if (filters.sortBy !== 'manual') {
      setFilters((prev) => ({ ...prev, sortBy: 'manual' }));
    }
  };

  const handlePinClick = useCallback(() => {
    playBoardSoundEffect('pin', soundEnabled);
  }, [soundEnabled]);

  const handleFocusQuickAdd = () => {
    setActiveSection('tasks');
    setComposerOpen(true);
    setTimeout(() => {
      composerInputRef.current?.focus();
      composerInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 0);
  };

  const handleSelectStatusView = (
    status: TaskStatusFilter,
    priority: TaskFilterState['priority'] = 'All',
  ) => {
    setFilters((prev) => ({ ...prev, status, priority }));
  };

  const handleSelectCategory = (category: TaskCategory | 'All') => {
    setFilters((prev) => ({ ...prev, category }));
  };

  const handleClearFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  if (showLanding) {
    return (
      <LandingPage
        userProfile={userProfile}
        authLoading={authLoading}
        authError={authError}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onOpenWorkspace={() => setShowLanding(false)}
      />
    );
  }

  if (focusModeActive) {
    return (
      <FocusModeView
        task={focusedTask}
        activeCount={activeFocusTasks.length}
        currentActiveIndex={currentFocusIndex}
        onCompleteTask={handleFocusCompleteTask}
        onStepTask={handleStepFocusTask}
        onExitFocusMode={handleExitFocusMode}
      />
    );
  }

  const defaultComposerCategory: TaskCategory =
    filters.category === 'All' ? (categories[0] ?? 'Work') : filters.category;

  const actorInfo =
    userProfile && firebaseUser
      ? { uid: firebaseUser.uid, email: userProfile.email }
      : null;

  const selectedIdSet = new Set(selectedTaskIds);
  const selectedCompletedCount = boardTasks.filter(
    (t) => selectedIdSet.has(t.id) && t.completed,
  ).length;
  const newlyAddedIdSet = new Set(newlyAddedTaskIds);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      <Sidebar
        tasks={boardTasks}
        categories={categories}
        filters={filters}
        activeSection={activeSection}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed((prev) => !prev)}
        collapsedSections={collapsedSections}
        onToggleSectionCollapsed={handleToggleSectionCollapsed}
        onSelectSection={setActiveSection}
        onSelectStatusView={handleSelectStatusView}
        onSelectCategory={handleSelectCategory}
        onAddCategory={handleAddCategory}
        onRemoveCategory={handleRemoveCategory}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        isSignedIn={Boolean(userProfile)}
        isAdmin={isAdmin}
        onOpenLanding={() => setShowLanding(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        teamCount={teamMembers.length}
        chatCount={chatMessages.length}
        archivedCount={archivedTasks.length}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <HeaderBar
          filters={filters}
          activeSection={activeSection}
          userProfile={userProfile}
          authLoading={authLoading}
          isAdmin={isAdmin}
          theme={theme}
          notificationPermission={notificationPermission}
          notificationsEnabled={notificationsEnabled}
          soundEnabled={soundEnabled}
          hasActiveTasks={activeFocusTasks.length > 0}
          onEnterFocusMode={() => handleEnterFocusMode()}
          onToggleNotifications={() => void handleToggleNotifications()}
          onToggleSound={() => setSoundEnabled((prev) => !prev)}
          onToggleTheme={handleToggleTheme}
          onSelectSection={setActiveSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onOpenLanding={() => setShowLanding(true)}
          onResetSampleData={handleResetSampleData}
        />

        <main className="flex-1 px-4 py-6 sm:px-8">
          <div className="mx-auto max-w-5xl space-y-6">
            {authError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-4 py-3 text-sm text-red-700 dark:text-red-300"
              >
                <span>{authError}</span>
                <button
                  type="button"
                  onClick={() => setAuthError(null)}
                  aria-label="Dismiss error"
                  className="rounded p-1 hover:bg-red-100 dark:hover:bg-red-900/50"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {isSuspended && (
              <div
                role="alert"
                className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/50 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
              >
                Your workspace account is currently suspended. Task modifications are disabled until an administrator reactivates your account.
              </div>
            )}

            {isCloudMode &&
              cloudTasksLoaded &&
              cloudTasks.length === 0 &&
              localTasks.length > 0 &&
              activeSection === 'tasks' && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 px-4 py-3">
                  <div className="text-sm text-slate-800 dark:text-slate-200">
                    Your Cloud Firestore workspace is empty. Import your{' '}
                    <span className="font-mono font-semibold tabular-nums">
                      {localTasks.length}
                    </span>{' '}
                    local tasks?
                  </div>
                  <button
                    type="button"
                    disabled={importingLocal}
                    onClick={handleImportLocal}
                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{importingLocal ? 'Importing…' : 'Import Local Tasks'}</span>
                  </button>
                </div>
              )}

            {activeSection === 'admin' ? (
              <AdminPanel
                userProfile={userProfile}
                isAdmin={isAdmin}
                users={adminUsers}
                workspaceTasks={adminTasks}
                workspaceCategories={adminCategories}
                auditLogs={adminLogs}
                onSignIn={handleSignIn}
                onSetUserRole={async (targetUser, role) => {
                  if (!actorInfo) return;
                  await adminSetUserRole(actorInfo, targetUser, role);
                }}
                onSetUserStatus={async (targetUser, status) => {
                  if (!actorInfo) return;
                  await adminSetUserStatus(actorInfo, targetUser, status);
                }}
                onToggleWorkspaceTask={async (task) => {
                  if (!actorInfo) return;
                  await adminToggleWorkspaceTask(actorInfo, task);
                }}
                onDeleteWorkspaceTask={async (task) => {
                  if (!actorInfo) return;
                  await adminDeleteWorkspaceTask(actorInfo, task);
                }}
                onDeleteWorkspaceCategory={async (category) => {
                  if (!actorInfo) return;
                  await adminDeleteWorkspaceCategory(actorInfo, category);
                }}
              />
            ) : activeSection === 'analytics' ? (
              <AnalyticsPanel
                tasks={tasks}
                teamMembers={teamMembers}
                categories={categories}
                theme={theme}
                now={now}
                onBackToTasks={() => setActiveSection('tasks')}
              />
            ) : activeSection === 'team' ? (
              <TeamPanel
                tasks={tasks}
                teamMembers={teamMembers}
                currentUserEmail={userProfile?.email}
                disabled={isSuspended}
                onAddMember={handleAddTeamMember}
                onRemoveMember={handleRemoveTeamMember}
                onViewMemberTasks={handleViewMemberTasks}
                onOpenTask={setEditingTask}
                onBackToTasks={() => setActiveSection('tasks')}
              />
            ) : activeSection === 'chat' ? (
              <ChatPanel
                tasks={tasks}
                messages={chatMessages}
                channelType={chatChannel}
                selectedTaskId={chatTaskId}
                currentUserId={firebaseUser?.uid ?? 'local_user'}
                isAdmin={isAdmin}
                disabled={isSuspended}
                onSelectChannel={handleSelectChatChannel}
                onSendMessage={handleSendChatMessage}
                onDeleteMessage={handleDeleteChatMessage}
                onFocusTask={(id) => handleEnterFocusMode(id)}
                onBackToTasks={() => setActiveSection('tasks')}
              />
            ) : activeSection === 'archive' ? (
              <ArchivePanel
                archivedTasks={archivedTasks}
                categories={categories}
                boardCompletedCount={stats.completed}
                disabled={isSuspended}
                onRestoreTask={handleRestoreTask}
                onDeleteTask={handleDeleteTask}
                onArchiveBoardCompleted={handleArchiveCompleted}
                onClearArchive={handleClearArchive}
                onBackToTasks={() => setActiveSection('tasks')}
              />
            ) : (
              <>
                <SummaryStrip
                  stats={stats}
                  categoryStats={categoryStats}
                  filters={filters}
                  onSelectStatusView={handleSelectStatusView}
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      {filters.category === 'All'
                        ? 'Task Queue'
                        : `${filters.category} Tasks`}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Click any metric above to filter, or add a new task below.
                    </p>
                  </div>

                  <button
                    type="button"
                    data-testid="new-task-button"
                    aria-expanded={composerOpen}
                    onClick={() => {
                      if (composerOpen) {
                        setComposerOpen(false);
                      } else {
                        handleFocusQuickAdd();
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 active:bg-blue-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>New Task</span>
                    <kbd
                      aria-hidden="true"
                      className="hidden sm:inline-flex items-center justify-center rounded bg-blue-700/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-blue-100"
                    >
                      N
                    </kbd>
                  </button>
                </div>

                {composerOpen && (
                  <TaskComposer
                    inputRef={composerInputRef}
                    categories={categories}
                    teamMembers={teamMembers}
                    defaultCategory={defaultComposerCategory}
                    onAddTask={handleAddTask}
                    onClose={() => setComposerOpen(false)}
                  />
                )}

                <section
                  aria-label="Task list"
                  className="rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs"
                >
                  <TaskToolbar
                    searchInputRef={searchInputRef}
                    filters={filters}
                    teamMembers={teamMembers}
                    completedCount={stats.completed}
                    visibleCount={visibleTasks.length}
                    totalCount={boardTasks.length}
                    bulkMode={bulkMode}
                    selectedCount={selectedTaskIds.length}
                    selectedCompletedCount={selectedCompletedCount}
                    allVisibleSelected={allVisibleSelected}
                    recentSearches={recentSearches}
                    onCommitSearch={handleCommitSearch}
                    onRemoveRecentSearch={handleRemoveRecentSearch}
                    onClearRecentSearches={handleClearRecentSearches}
                    onToggleBulkMode={handleToggleBulkMode}
                    onToggleSelectAllVisible={handleToggleSelectAllVisible}
                    onBatchComplete={handleBatchComplete}
                    onBatchArchive={handleBatchArchive}
                    onBatchDelete={handleBatchDelete}
                    onStatusChange={(status) =>
                      setFilters((prev) => ({ ...prev, status, priority: 'All' }))
                    }
                    onAssigneeChange={(assigneeId) =>
                      setFilters((prev) => ({ ...prev, assigneeId }))
                    }
                    onQueryChange={(query) =>
                      setFilters((prev) => ({ ...prev, query }))
                    }
                    onSortChange={(sortBy: TaskSortOption) =>
                      setFilters((prev) => ({ ...prev, sortBy }))
                    }
                    onArchiveCompleted={handleArchiveCompleted}
                    onClearCompleted={handleClearCompleted}
                  />

                  <div
                    data-testid="blackboard-surface"
                    className="relative border-t-4 border-stone-700 dark:border-stone-800 bg-[#182420] dark:bg-[#101815] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.06),transparent_65%)] shadow-[inset_0_2px_18px_rgba(0,0,0,0.45)]"
                  >
                    {visibleTasks.length > 0 ? (
                      <ul
                        data-testid="task-list"
                        className="grid grid-cols-1 md:grid-cols-2 gap-6 px-4 py-6 sm:px-6 sm:py-7"
                      >
                        {visibleTasks.map((task, index) => {
                          const isCollaboratorOnly = Boolean(
                            isCloudMode &&
                              firebaseUser &&
                              task.ownerId &&
                              task.ownerId !== firebaseUser.uid &&
                              !isAdmin,
                          );
                          return (
                            <TaskRow
                              key={task.id}
                              task={task}
                              index={index}
                              categories={categories}
                              todayIsoDate={todayIsoDate}
                              now={now}
                              bulkMode={bulkMode}
                              isSelected={selectedIdSet.has(task.id)}
                              isNewlyAdded={newlyAddedIdSet.has(task.id)}
                              isDragging={draggedTaskId === task.id}
                              isDropTarget={
                                dropTargetTaskId === task.id && draggedTaskId !== task.id
                              }
                              isCollaboratorOnly={isCollaboratorOnly}
                              chatCount={chatCountsByTask[task.id] ?? 0}
                              latestChatMessage={latestChatByTask[task.id] ?? null}
                              teamMembers={teamMembers}
                              onToggleSelect={handleToggleTaskSelect}
                              onToggleComplete={handleToggleComplete}
                              onEdit={setEditingTask}
                              onDelete={handleDeleteTask}
                              onFocus={(id) => handleEnterFocusMode(id)}
                              onOpenChat={handleOpenTaskChat}
                              onQuickAssign={handleQuickAssignTask}
                              onPostTaskTeamCheckin={handlePostTaskTeamCheckin}
                              onDragStart={(id) => {
                                setDraggedTaskId(id);
                                setDropTargetTaskId(id);
                              }}
                              onDragOver={(id) => {
                                if (dropTargetTaskId !== id) {
                                  setDropTargetTaskId(id);
                                }
                              }}
                              onDrop={handleReorderDrop}
                              onDragEnd={() => {
                                setDraggedTaskId(null);
                                setDropTargetTaskId(null);
                              }}
                              onMoveByOffset={handleMoveByOffset}
                              onPinClick={handlePinClick}
                              onArchive={handleArchiveTask}
                            />
                          );
                        })}
                      </ul>
                    ) : (
                      <EmptyState
                        hasAnyTasks={boardTasks.length > 0}
                        onAddFirstTask={handleFocusQuickAdd}
                        onClearFilters={handleClearFilters}
                      />
                    )}
                  </div>
                </section>
              </>
            )}
          </div>
        </main>
      </div>

      <EditTaskModal
        task={editingTask}
        categories={categories}
        teamMembers={teamMembers}
        onClose={() => setEditingTask(null)}
        onSave={handleSaveEdit}
      />

      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      {activeReminderAlert && (
        <div
          data-testid="reminder-alert-toast"
          role="status"
          aria-live="assertive"
          className="fixed bottom-4 left-4 sm:left-auto sm:right-4 z-50 flex max-w-sm items-center gap-3 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-slate-900 px-4 py-3 text-sm text-amber-950 dark:text-amber-100 shadow-lg"
        >
          <BellRing
            className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
              Reminder reached
            </p>
            <p className="truncate font-medium">{activeReminderAlert.title}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveSection('tasks');
              setEditingTask(activeReminderAlert);
              setActiveReminderAlert(null);
            }}
            className="rounded px-2 py-1 text-xs font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Open
          </button>
          <button
            type="button"
            onClick={() => setActiveReminderAlert(null)}
            aria-label="Dismiss reminder alert"
            className="rounded p-1 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {recentlyDeleted && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-40 flex items-center justify-between sm:justify-start gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 px-4 py-2.5 text-sm text-white shadow-lg"
        >
          <span className="truncate max-w-xs">
            Deleted &ldquo;{recentlyDeleted.task.title}&rdquo;
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-blue-300 hover:bg-slate-800 dark:hover:bg-slate-700 hover:text-blue-200 whitespace-nowrap"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={() => setRecentlyDeleted(null)}
            aria-label="Dismiss notification"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 dark:hover:bg-slate-700 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
