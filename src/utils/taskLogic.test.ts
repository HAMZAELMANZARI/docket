import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addTask,
  archiveCompletedTasks,
  archiveTask,
  batchArchiveTasks,
  batchCompleteTasks,
  batchDeleteTasks,
  buildCompletionHistory30Days,
  buildReminderNotificationOptions,
  buildTaskTeamPersona,
  calculateNextDueDate,
  clearArchivedTasks,
  clearCompletedTasks,
  combineReminderDateAndTime,
  computeCategoryFilteredStats,
  computeCategoryProgress,
  computeTaskStats,
  computeTeamWorkload,
  countMessagesByTask,
  createChatMessageRecord,
  createTask,
  createTeamMemberRecord,
  deleteTask,
  filterAndSortTasks,
  filterArchivedTasks,
  filterChatMessages,
  findDueRemindersToNotify,
  findNextReminderDelayMs,
  formatDueDate,
  formatReminderDisplay,
  formatRepeatLabel,
  formatVoiceRecognitionError,
  generateNextOccurrence,
  getActiveTasksForFocus,
  getArchivedTasks,
  getBoardTasks,
  getCategoryPaperColor,
  getLatestMessageByTask,
  getNextActiveTaskId,
  getReminderNotificationKey,
  getReminderStatus,
  getTaskPaperAppearance,
  isDueOverdue,
  mergeVoiceTranscript,
  moveTaskByOffset,
  parseCollaboratorEmailsInput,
  parseReminderDateTime,
  recordRecentSearch,
  removeCategoryAndReassignTasks,
  removeRecentSearch,
  reorderTasks,
  resolveFocusTask,
  restoreArchivedTask,
  splitReminderDateAndTime,
  toggleTaskCompletion,
  updateTask,
  validateCategoryName,
  validateChatMessageBody,
  validateTaskTitle,
  validateTeamMemberInput,
} from './taskLogic';
import {
  createBoardSoundEngine,
  resolveToggleSoundEvent,
  SOUND_PRESETS,
  type AudioContextLike,
  type BoardSoundEvent,
} from './soundEffects';
import type { Task, TaskFilterState } from '../types/task';

const BASE_DATE = new Date('2026-11-23T12:00:00.000Z');

test('validateTaskTitle rejects blank strings and overly long titles', () => {
  assert.equal(validateTaskTitle('').valid, false);
  assert.equal(validateTaskTitle('   \t\n  ').valid, false);
  assert.equal(validateTaskTitle('a'.repeat(161)).valid, false);

  const ok = validateTaskTitle('  Write release notes  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.normalizedTitle, 'Write release notes');
});

test('createTask and addTask build and prepend a normalized task', () => {
  const initial: Task[] = [];
  const task = createTask(
    {
      title: '  Review pull request #42  ',
      notes: '  Check test coverage  ',
      priority: 'high',
      category: 'Engineering',
      dueDate: '2026-11-25',
    },
    BASE_DATE,
    'task_1',
  );

  assert.equal(task.id, 'task_1');
  assert.equal(task.title, 'Review pull request #42');
  assert.equal(task.notes, 'Check test coverage');
  assert.equal(task.completed, false);
  assert.equal(task.priority, 'high');
  assert.equal(task.category, 'Engineering');
  assert.equal(task.dueDate, '2026-11-25');

  const next = addTask(initial, task);
  assert.equal(next.length, 1);
  assert.equal(next[0].id, 'task_1');
});

test('updateTask modifies fields and rejects invalid empty titles', () => {
  const t1 = createTask({ title: 'Initial title', priority: 'low' }, BASE_DATE, 't1');
  const updated = updateTask(
    [t1],
    't1',
    { title: '  Updated title  ', priority: 'high', category: 'Design' },
    new Date('2026-11-23T13:00:00.000Z'),
  );

  assert.equal(updated[0].title, 'Updated title');
  assert.equal(updated[0].priority, 'high');
  assert.equal(updated[0].category, 'Design');
  assert.notEqual(updated[0].updatedAt, t1.updatedAt);

  assert.throws(() => updateTask([t1], 't1', { title: '   ' }));
});

test('toggleTaskCompletion flips completed flag cleanly', () => {
  const t1 = createTask({ title: 'Draft proposal' }, BASE_DATE, 't1');
  const afterComplete = toggleTaskCompletion([t1], 't1', BASE_DATE);
  assert.equal(afterComplete[0].completed, true);

  const afterReopen = toggleTaskCompletion(afterComplete, 't1', BASE_DATE);
  assert.equal(afterReopen[0].completed, false);
});

test('deleteTask and clearCompletedTasks remove matching items', () => {
  const t1 = createTask({ title: 'Task A' }, BASE_DATE, 't1');
  const t2 = { ...createTask({ title: 'Task B' }, BASE_DATE, 't2'), completed: true };
  const t3 = createTask({ title: 'Task C' }, BASE_DATE, 't3');

  const afterDelete = deleteTask([t1, t2, t3], 't1');
  assert.deepEqual(
    afterDelete.map((t) => t.id),
    ['t2', 't3'],
  );

  const afterClear = clearCompletedTasks(afterDelete);
  assert.deepEqual(
    afterClear.map((t) => t.id),
    ['t3'],
  );
});

test('filterAndSortTasks filters by status, category, priority, query and sorts correctly', () => {
  const t1 = createTask(
    { title: 'Audit design tokens', priority: 'medium', category: 'Design', dueDate: '2026-11-26' },
    new Date('2026-11-23T10:00:00.000Z'),
    't1',
  );
  const t2 = {
    ...createTask(
      { title: 'Ship authentication fix', priority: 'high', category: 'Engineering', dueDate: '2026-11-24' },
      new Date('2026-11-23T11:00:00.000Z'),
      't2',
    ),
    completed: true,
  };
  const t3 = createTask(
    { title: 'Prepare sprint retrospective', priority: 'high', category: 'Work', dueDate: null },
    new Date('2026-11-23T12:00:00.000Z'),
    't3',
  );

  const list = [t1, t2, t3];

  const baseFilters: TaskFilterState = {
    status: 'all',
    category: 'All',
    priority: 'All',
    query: '',
    sortBy: 'priorityDesc',
  };

  assert.deepEqual(
    filterAndSortTasks(list, baseFilters).map((t) => t.id),
    ['t3', 't2', 't1'],
  );

  assert.deepEqual(
    filterAndSortTasks(list, { ...baseFilters, status: 'active' }).map((t) => t.id),
    ['t3', 't1'],
  );

  assert.deepEqual(
    filterAndSortTasks(list, { ...baseFilters, status: 'completed' }).map((t) => t.id),
    ['t2'],
  );

  assert.deepEqual(
    filterAndSortTasks(list, { ...baseFilters, query: 'tokens' }).map((t) => t.id),
    ['t1'],
  );

  assert.deepEqual(
    filterAndSortTasks(list, { ...baseFilters, sortBy: 'dueDateAsc' }).map((t) => t.id),
    ['t2', 't1', 't3'],
  );
});

test('computeTaskStats and date helpers return accurate metrics', () => {
  const t1 = createTask({ title: 'High active', priority: 'high', dueDate: '2026-11-20' }, BASE_DATE, 't1');
  const t2 = { ...createTask({ title: 'High done', priority: 'high' }, BASE_DATE, 't2'), completed: true };
  const t3 = createTask({ title: 'Low active', priority: 'low' }, BASE_DATE, 't3');

  const stats = computeTaskStats([t1, t2, t3]);
  assert.equal(stats.total, 3);
  assert.equal(stats.active, 2);
  assert.equal(stats.completed, 1);
  assert.equal(stats.highPriorityActive, 1);
  assert.equal(stats.completionRate, 33);

  assert.equal(formatDueDate('2026-11-25'), 'Nov 25');
  assert.equal(isDueOverdue('2026-11-20', false, '2026-11-23'), true);
  assert.equal(isDueOverdue('2026-11-20', true, '2026-11-23'), false);
});

test('calculateNextDueDate advances daily, weekly, and monthly with month-end clamping', () => {
  assert.equal(calculateNextDueDate('2026-11-24', 'daily', BASE_DATE), '2026-11-25');
  assert.equal(calculateNextDueDate('2026-11-24', 'weekly', BASE_DATE), '2026-12-01');
  assert.equal(calculateNextDueDate('2026-11-24', 'monthly', BASE_DATE), '2026-12-24');
  // Month-end clamping: Jan 31 -> Feb 28 (non-leap year 2026)
  assert.equal(calculateNextDueDate('2026-01-31', 'monthly', BASE_DATE), '2026-02-28');
  // Null dueDate falls back to referenceDate
  assert.equal(calculateNextDueDate(null, 'daily', new Date(2026, 10, 23, 12, 0, 0)), '2026-11-24');
});

test('generateNextOccurrence creates next active task only when repeat is not none', () => {
  const nonRepeating = createTask({ title: 'One-off', repeat: 'none' }, BASE_DATE, 't_none');
  assert.equal(generateNextOccurrence(nonRepeating, BASE_DATE), null);

  const weekly = createTask(
    {
      title: 'Team standup notes',
      notes: 'Share blockers',
      priority: 'high',
      category: 'Engineering',
      dueDate: '2026-11-24',
      repeat: 'weekly',
    },
    BASE_DATE,
    't_weekly',
  );

  const next = generateNextOccurrence(weekly, BASE_DATE, 't_weekly_next');
  assert.ok(next);
  assert.equal(next.id, 't_weekly_next');
  assert.equal(next.title, 'Team standup notes');
  assert.equal(next.notes, 'Share blockers');
  assert.equal(next.priority, 'high');
  assert.equal(next.category, 'Engineering');
  assert.equal(next.dueDate, '2026-12-01');
  assert.equal(next.repeat, 'weekly');
  assert.equal(next.completed, false);
  assert.equal(formatRepeatLabel(next.repeat), 'Repeats weekly');
});

test('toggleTaskCompletion automatically generates next occurrence for recurring tasks without duplicating on reopen', () => {
  const recurring = createTask(
    {
      title: 'Daily inbox triage',
      dueDate: '2026-11-23',
      repeat: 'daily',
    },
    BASE_DATE,
    't_daily',
  );

  const afterComplete = toggleTaskCompletion([recurring], 't_daily', BASE_DATE);
  assert.equal(afterComplete.length, 2);

  const spawned = afterComplete.find((t) => t.id !== 't_daily');
  const completedOriginal = afterComplete.find((t) => t.id === 't_daily');

  assert.ok(completedOriginal);
  assert.equal(completedOriginal.completed, true);
  assert.equal(completedOriginal.recurrenceSpawned, true);

  assert.ok(spawned);
  assert.equal(spawned.completed, false);
  assert.equal(spawned.title, 'Daily inbox triage');
  assert.equal(spawned.dueDate, '2026-11-24');
  assert.equal(spawned.repeat, 'daily');

  // Unchecking and re-checking original does not spawn another duplicate
  const afterUncheck = toggleTaskCompletion(afterComplete, 't_daily', BASE_DATE);
  assert.equal(afterUncheck.length, 2);
});

test('reorderTasks and moveTaskByOffset reorder items cleanly', () => {
  const t1 = createTask({ title: 'First' }, BASE_DATE, 't1');
  const t2 = createTask({ title: 'Second' }, BASE_DATE, 't2');
  const t3 = createTask({ title: 'Third' }, BASE_DATE, 't3');
  const list = [t1, t2, t3];

  const movedDown = reorderTasks(list, 't1', 't3');
  assert.deepEqual(
    movedDown.map((t) => t.id),
    ['t2', 't3', 't1'],
  );

  const movedUp = reorderTasks(movedDown, 't1', 't2');
  assert.deepEqual(
    movedUp.map((t) => t.id),
    ['t1', 't2', 't3'],
  );

  const nudged = moveTaskByOffset(list, 't3', -1);
  assert.deepEqual(
    nudged.map((t) => t.id),
    ['t1', 't3', 't2'],
  );

  const manualSorted = filterAndSortTasks(movedDown, {
    status: 'all',
    category: 'All',
    priority: 'All',
    query: '',
    sortBy: 'manual',
  });
  assert.deepEqual(
    manualSorted.map((t) => t.id),
    ['t2', 't3', 't1'],
  );
});

test('validateCategoryName rejects empty, reserved, overly long, and duplicate names', () => {
  const existing = ['Work', 'Engineering', 'Design', 'Personal'];
  assert.equal(validateCategoryName('   ', existing).valid, false);
  assert.equal(validateCategoryName('All', existing).valid, false);
  assert.equal(validateCategoryName('work', existing).valid, false);
  assert.equal(validateCategoryName('a'.repeat(33), existing).valid, false);

  const ok = validateCategoryName('  Marketing  ', existing);
  assert.equal(ok.valid, true);
  assert.equal(ok.normalizedName, 'Marketing');
});

test('computeCategoryProgress calculates completed counts and rounded percentages per category', () => {
  const workOpen = createTask({ title: 'Work 1', category: 'Work' }, BASE_DATE, 'w1');
  const workDone = { ...createTask({ title: 'Work 2', category: 'Work' }, BASE_DATE, 'w2'), completed: true };
  const workDone2 = { ...createTask({ title: 'Work 3', category: 'Work' }, BASE_DATE, 'w3'), completed: true };
  const engDone = { ...createTask({ title: 'Eng 1', category: 'Engineering' }, BASE_DATE, 'e1'), completed: true };

  const progress = computeCategoryProgress(
    [workOpen, workDone, workDone2, engDone],
    ['Work', 'Engineering', 'Design'],
  );

  assert.deepEqual(progress, [
    { category: 'Work', total: 3, completed: 2, active: 1, percentage: 67 },
    { category: 'Engineering', total: 1, completed: 1, active: 0, percentage: 100 },
    { category: 'Design', total: 0, completed: 0, active: 0, percentage: 0 },
  ]);
});

test('reminder helpers parse date+time, detect approaching/overdue/scheduled status, and carry over on recurrence', () => {
  assert.ok(parseReminderDateTime('2026-11-24T14:30'));
  assert.equal(parseReminderDateTime('2026-02-30T10:00'), null);
  assert.equal(parseReminderDateTime('2026-11-24T25:00'), null);

  assert.deepEqual(splitReminderDateAndTime('2026-11-24T09:15'), {
    date: '2026-11-24',
    time: '09:15',
  });
  assert.equal(combineReminderDateAndTime('2026-11-24', ''), '2026-11-24T09:00');
  assert.equal(combineReminderDateAndTime('', '15:45', '2026-11-24'), '2026-11-24T15:45');
  assert.equal(combineReminderDateAndTime('', ''), null);

  const now = new Date(2026, 10, 24, 10, 0, 0, 0);
  assert.equal(getReminderStatus('2026-11-24T10:45', false, now), 'approaching');
  assert.equal(getReminderStatus('2026-11-24T09:30', false, now), 'overdue');
  assert.equal(getReminderStatus('2026-11-25T10:00', false, now), 'scheduled');
  assert.equal(getReminderStatus('2026-11-24T10:45', true, now), 'none');

  const approachingDisplay = formatReminderDisplay('2026-11-24T10:45', false, now);
  assert.equal(approachingDisplay?.status, 'approaching');
  assert.match(approachingDisplay?.label ?? '', /45m/);

  const recurringWithReminder = createTask(
    {
      title: 'Standup check',
      dueDate: '2026-11-24',
      reminderAt: '2026-11-24T09:30',
      repeat: 'daily',
    },
    now,
    'rec_rem',
  );
  const spawned = generateNextOccurrence(recurringWithReminder, now, 'rec_rem_next');
  assert.equal(spawned?.reminderAt, '2026-11-25T09:30');
});

test('batchCompleteTasks completes selected active tasks with recurrence and skips already completed tasks', () => {
  const t1 = createTask({ title: 'Batch 1', repeat: 'none' }, BASE_DATE, 'b1');
  const t2 = { ...createTask({ title: 'Batch 2' }, BASE_DATE, 'b2'), completed: true };
  const t3 = createTask(
    { title: 'Batch 3 recurring', dueDate: '2026-11-24', repeat: 'daily' },
    BASE_DATE,
    'b3',
  );
  const t4 = createTask({ title: 'Unselected' }, BASE_DATE, 'b4');

  const result = batchCompleteTasks([t1, t2, t3, t4], ['b1', 'b2', 'b3'], BASE_DATE);
  assert.equal(result.length, 5);
  assert.equal(result.find((t) => t.id === 'b1')?.completed, true);
  assert.equal(result.find((t) => t.id === 'b2')?.completed, true);
  assert.equal(result.find((t) => t.id === 'b3')?.completed, true);
  assert.equal(result.find((t) => t.id === 'b4')?.completed, false);
  const spawned = result.find((t) => !['b1', 'b2', 'b3', 'b4'].includes(t.id));
  assert.ok(spawned);
  assert.equal(spawned.completed, false);
  assert.equal(spawned.dueDate, '2026-11-25');
});

test('batchDeleteTasks removes all selected task ids', () => {
  const t1 = createTask({ title: 'Keep 1' }, BASE_DATE, 'k1');
  const t2 = createTask({ title: 'Delete 1' }, BASE_DATE, 'd1');
  const t3 = createTask({ title: 'Delete 2' }, BASE_DATE, 'd2');

  const remaining = batchDeleteTasks([t1, t2, t3], ['d1', 'd2']);
  assert.deepEqual(
    remaining.map((t) => t.id),
    ['k1'],
  );
});

test('removeCategoryAndReassignTasks removes category, reassigns matching tasks, and guards last category', () => {
  const t1 = createTask({ title: 'Task A', category: 'Design' }, BASE_DATE, 'c1');
  const t2 = createTask({ title: 'Task B', category: 'Work' }, BASE_DATE, 'c2');

  const res = removeCategoryAndReassignTasks(['Work', 'Design'], [t1, t2], 'Design', BASE_DATE);
  assert.equal(res.removed, true);
  assert.deepEqual(res.categories, ['Work']);
  assert.equal(res.fallbackCategory, 'Work');
  assert.equal(res.tasks[0].category, 'Work');
  assert.equal(res.tasks[1].category, 'Work');

  const blocked = removeCategoryAndReassignTasks(['Work'], res.tasks, 'Work', BASE_DATE);
  assert.equal(blocked.removed, false);
  assert.deepEqual(blocked.categories, ['Work']);
});

test('recordRecentSearch and removeRecentSearch deduplicate, cap, and remove queries cleanly', () => {
  let history: string[] = [];
  history = recordRecentSearch(history, '   ');
  assert.deepEqual(history, []);

  history = recordRecentSearch(history, 'roadmap');
  history = recordRecentSearch(history, 'dental');
  history = recordRecentSearch(history, 'ROADMAP');
  assert.deepEqual(history, ['ROADMAP', 'dental']);

  for (const term of ['q1', 'q2', 'q3', 'q4', 'q5']) {
    history = recordRecentSearch(history, term, 5);
  }
  assert.equal(history.length, 5);
  assert.equal(history[0], 'q5');

  const removed = removeRecentSearch(history, 'Q3');
  assert.equal(removed.includes('q3'), false);
  assert.equal(removed.length, 4);
});

test('completedAt is recorded on completion, cleared on reopen, and plotted accurately over 30 days', () => {
  const ref = new Date(2026, 10, 24, 15, 0, 0); // Nov 24, 2026 local
  const day0 = new Date(2026, 10, 24, 10, 0, 0);
  const dayMinus5 = new Date(2026, 10, 19, 10, 0, 0);
  const dayMinus40 = new Date(2026, 9, 15, 10, 0, 0);

  let t1 = createTask({ title: 'Today completion' }, day0, 'a1');
  [t1] = toggleTaskCompletion([t1], 'a1', day0);
  assert.ok(t1.completedAt);

  const [reopened] = toggleTaskCompletion([t1], 'a1', day0);
  assert.equal(reopened.completed, false);
  assert.equal(reopened.completedAt, null);

  const t2 = {
    ...createTask({ title: '5 days ago' }, dayMinus5, 'a2'),
    completed: true,
    completedAt: dayMinus5.toISOString(),
  };
  const t3 = {
    ...createTask({ title: '40 days ago' }, dayMinus40, 'a3'),
    completed: true,
    completedAt: dayMinus40.toISOString(),
  };
  const openTask = createTask({ title: 'Still open' }, day0, 'a4');

  const series = buildCompletionHistory30Days([t1, t2, t3, openTask], ref);
  assert.equal(series.length, 30);
  assert.equal(series[0].date, '2026-10-26');
  assert.equal(series[29].date, '2026-11-24');

  const nov19Point = series.find((p) => p.date === '2026-11-19');
  const nov24Point = series.find((p) => p.date === '2026-11-24');
  assert.equal(nov19Point?.completed, 1);
  assert.equal(nov24Point?.completed, 1);
  // Prior 40-day-old completion (1) + Nov 19 (1) + Nov 24 (1) = 3 cumulative
  assert.equal(nov24Point?.cumulativeCompleted, 3);
});

test('team validation, workload breakdown, collaborator emails, and assignee filtering work cleanly', () => {
  const m1 = createTeamMemberRecord(
    {
      name: 'Alex Rivera',
      email: 'ALEX@docket.team',
      role: 'Lead',
      responsibility: 'Release Delivery',
    },
    [],
    BASE_DATE,
    'tm_1',
  );
  assert.equal(m1.email, 'alex@docket.team');

  const dupCheck = validateTeamMemberInput(
    {
      name: 'Duplicate',
      email: 'alex@docket.team',
      role: 'Contributor',
      responsibility: 'QA',
    },
    [m1],
  );
  assert.equal(dupCheck.valid, false);

  const invalidEmail = validateTeamMemberInput(
    {
      name: 'Bad Email',
      email: 'not-an-email',
      role: 'Reviewer',
      responsibility: 'Design',
    },
    [m1],
  );
  assert.equal(invalidEmail.valid, false);

  assert.deepEqual(
    parseCollaboratorEmailsInput('sam@docket.team, invalid, SAM@docket.team; pat@docket.team'),
    ['sam@docket.team', 'pat@docket.team'],
  );

  const tAssignedOpen = createTask(
    {
      title: 'Prepare launch checklist',
      assigneeId: m1.id,
      assigneeName: m1.name,
      assigneeEmail: m1.email,
      responsibility: 'Launch QA',
      collaboratorEmails: ['sam@docket.team'],
    },
    BASE_DATE,
    'ta_1',
  );
  const tAssignedDone = {
    ...createTask(
      {
        title: 'Ship API contract',
        assigneeId: m1.id,
        assigneeName: m1.name,
        assigneeEmail: m1.email,
      },
      BASE_DATE,
      'ta_2',
    ),
    completed: true,
    completedAt: BASE_DATE.toISOString(),
  };
  const tUnassigned = createTask({ title: 'Personal errand' }, BASE_DATE, 'ta_3');

  const workload = computeTeamWorkload([tAssignedOpen, tAssignedDone, tUnassigned], [m1]);
  assert.deepEqual(workload, [
    {
      memberId: 'tm_1',
      name: 'Alex Rivera',
      email: 'alex@docket.team',
      role: 'Lead',
      responsibility: 'Release Delivery',
      total: 2,
      active: 1,
      completed: 1,
      completionRate: 50,
    },
  ]);

  const byAssignee = filterAndSortTasks([tAssignedOpen, tAssignedDone, tUnassigned], {
    status: 'all',
    category: 'All',
    priority: 'All',
    assigneeId: 'tm_1',
    query: '',
    sortBy: 'manual',
  });
  assert.deepEqual(
    byAssignee.map((t) => t.id),
    ['ta_1', 'ta_2'],
  );

  const unassignedOnly = filterAndSortTasks([tAssignedOpen, tAssignedDone, tUnassigned], {
    status: 'all',
    category: 'All',
    priority: 'All',
    assigneeId: 'unassigned',
    query: '',
    sortBy: 'manual',
  });
  assert.deepEqual(
    unassignedOnly.map((t) => t.id),
    ['ta_3'],
  );
});

test('browser notification reminder scheduler detects due tasks once and calculates next timeout delay', () => {
  const now = new Date(2026, 10, 24, 10, 0, 0);

  const dueNow = createTask(
    {
      title: 'Send release notes',
      category: 'Work',
      priority: 'high',
      reminderAt: '2026-11-24T10:00',
      notes: 'Include migration summary',
    },
    now,
    'rem_due',
  );
  const dueRecent = createTask(
    {
      title: 'Standup sync',
      reminderAt: '2026-11-24T09:55',
    },
    now,
    'rem_recent',
  );
  const completedDue = {
    ...createTask(
      { title: 'Already done', reminderAt: '2026-11-24T09:50' },
      now,
      'rem_done',
    ),
    completed: true,
  };
  const upcoming = createTask(
    {
      title: 'Design review',
      reminderAt: '2026-11-24T10:15',
    },
    now,
    'rem_upcoming',
  );
  const ancientDue = createTask(
    {
      title: 'Old stale task',
      reminderAt: '2026-11-20T09:00',
    },
    now,
    'rem_ancient',
  );

  const tasks = [dueNow, dueRecent, completedDue, upcoming, ancientDue];
  const due = findDueRemindersToNotify(tasks, now, new Set());
  assert.deepEqual(
    due.map((t) => t.id),
    ['rem_due', 'rem_recent'],
  );

  const notified = new Set([
    getReminderNotificationKey('rem_due', '2026-11-24T10:00'),
    getReminderNotificationKey('rem_recent', '2026-11-24T09:55'),
  ]);
  assert.deepEqual(findDueRemindersToNotify(tasks, now, notified), []);

  // Editing reminder time creates a new key so it notifies again when reached
  const rescheduled = { ...dueNow, reminderAt: '2026-11-24T10:00' };
  const delayBefore = findNextReminderDelayMs([upcoming, rescheduled], now, notified);
  assert.equal(delayBefore, 15 * 60 * 1000);

  const opts = buildReminderNotificationOptions(dueNow);
  assert.equal(opts.title, 'Reminder: Send release notes');
  assert.ok(opts.body.includes('Work · High priority'));
  assert.ok(opts.body.includes('Include migration summary'));
  assert.equal(opts.tag, 'rem_due::2026-11-24T10:00');
});

test('focus mode helpers resolve selected task and cycle cleanly across active tasks', () => {
  const t1 = createTask({ title: 'First active' }, BASE_DATE, 'f1');
  const t2 = { ...createTask({ title: 'Completed skip' }, BASE_DATE, 'f2'), completed: true };
  const t3 = createTask({ title: 'Second active' }, BASE_DATE, 'f3');
  const list = [t1, t2, t3];

  assert.deepEqual(
    getActiveTasksForFocus(list).map((t) => t.id),
    ['f1', 'f3'],
  );
  assert.equal(resolveFocusTask(list, 'f1')?.title, 'First active');
  assert.equal(resolveFocusTask(list, 'missing'), null);

  assert.equal(getNextActiveTaskId(list, 'f1', 1), 'f3');
  assert.equal(getNextActiveTaskId(list, 'f3', 1), 'f1');
  assert.equal(getNextActiveTaskId(list, 'f1', -1), 'f3');
  // When current task was just completed (not in active list), jumps to first active
  assert.equal(getNextActiveTaskId(list, 'f2', 1), 'f1');
  assert.equal(getNextActiveTaskId([t2], 'f2', 1), null);
});

test('team chat helpers validate messages, create all/task records, filter, and count per task', () => {
  assert.equal(validateChatMessageBody('   ').valid, false);
  assert.equal(validateChatMessageBody('a'.repeat(1001)).valid, false);
  assert.equal(validateChatMessageBody('  Ship today  ').normalizedBody, 'Ship today');

  const allMsg = createChatMessageRecord(
    {
      channelType: 'all',
      body: '  Standup at 10am  ',
      senderName: 'Alex Rivera',
      senderEmail: 'alex@docket.team',
    },
    new Date('2026-11-24T09:00:00.000Z'),
    'm1',
  );
  assert.equal(allMsg.channelType, 'all');
  assert.equal(allMsg.taskId, '');
  assert.equal(allMsg.body, 'Standup at 10am');

  const taskMsg1 = createChatMessageRecord(
    {
      channelType: 'task',
      taskId: 'task_1',
      taskTitle: 'Audit mobile UI',
      body: 'Checking 390px viewport spacing.',
      senderName: 'Samira Chen',
      senderEmail: 'samira@docket.team',
      participantEmails: ['samira@docket.team', 'invalid'],
    },
    new Date('2026-11-24T09:05:00.000Z'),
    'm2',
  );
  assert.deepEqual(taskMsg1.participantEmails, ['samira@docket.team']);

  const taskMsg2 = createChatMessageRecord(
    {
      channelType: 'task',
      taskId: 'task_1',
      taskTitle: 'Audit mobile UI',
      body: 'Looks clean!',
    },
    new Date('2026-11-24T09:10:00.000Z'),
    'm3',
  );

  const all = [taskMsg2, allMsg, taskMsg1];
  assert.deepEqual(
    filterChatMessages(all, 'all').map((m) => m.id),
    ['m1'],
  );
  assert.deepEqual(
    filterChatMessages(all, 'task', 'task_1').map((m) => m.id),
    ['m2', 'm3'],
  );
  assert.deepEqual(countMessagesByTask(all), { task_1: 2 });
});

test('voice dictation helpers merge transcripts cleanly and format speech errors', () => {
  assert.equal(mergeVoiceTranscript('', '  Prepare   sprint   demo  '), 'Prepare sprint demo');
  assert.equal(
    mergeVoiceTranscript('Weekly sync:', 'add QA checklist'),
    'Weekly sync: add QA checklist',
  );
  assert.equal(mergeVoiceTranscript('Existing title', '   '), 'Existing title');
  assert.equal(mergeVoiceTranscript('', 'a'.repeat(200), 160).length, 160);

  assert.equal(formatVoiceRecognitionError('aborted'), null);
  assert.match(formatVoiceRecognitionError('not-allowed') ?? '', /permission/i);
  assert.match(formatVoiceRecognitionError('audio-capture') ?? '', /microphone/i);
  assert.match(formatVoiceRecognitionError('no-speech') ?? '', /speech/i);
  assert.match(formatVoiceRecognitionError('network') ?? '', /network/i);
});

test('computeCategoryFilteredStats calculates completion rate scoped to active category', () => {
  const workDone = {
    ...createTask({ title: 'Work done', category: 'Work', priority: 'high' }, BASE_DATE, 'cs_1'),
    completed: true,
    completedAt: BASE_DATE.toISOString(),
  };
  const workOpen = createTask(
    { title: 'Work open', category: 'Work', priority: 'high' },
    BASE_DATE,
    'cs_2',
  );
  const engOpen = createTask(
    { title: 'Eng open', category: 'Engineering', priority: 'medium' },
    BASE_DATE,
    'cs_3',
  );
  const all = [workDone, workOpen, engOpen];

  const allStats = computeCategoryFilteredStats(all, 'All');
  assert.equal(allStats.total, 3);
  assert.equal(allStats.completed, 1);
  assert.equal(allStats.completionRate, 33);

  const workStats = computeCategoryFilteredStats(all, 'Work');
  assert.equal(workStats.total, 2);
  assert.equal(workStats.active, 1);
  assert.equal(workStats.completed, 1);
  assert.equal(workStats.highPriorityActive, 1);
  assert.equal(workStats.completionRate, 50);

  const engStats = computeCategoryFilteredStats(all, 'Engineering');
  assert.equal(engStats.total, 1);
  assert.equal(engStats.completed, 0);
  assert.equal(engStats.completionRate, 0);

  const emptyStats = computeCategoryFilteredStats(all, 'Personal');
  assert.equal(emptyStats.total, 0);
  assert.equal(emptyStats.completionRate, 0);
});

test('getTaskPaperAppearance and buildTaskTeamPersona produce deterministic board and team metadata', () => {
  const taskHigh = createTask(
    {
      title: 'Finalize sprint board',
      category: 'Work',
      priority: 'high',
      assigneeId: 'tm_alex',
      assigneeName: 'Alex Rivera',
      assigneeEmail: 'alex@docket.team',
      responsibility: 'Sprint Lead',
      collaboratorEmails: ['samira@docket.team'],
    },
    BASE_DATE,
    'paper_1',
  );

  const appearanceA = getTaskPaperAppearance(taskHigh);
  const appearanceB = getTaskPaperAppearance(taskHigh);
  assert.deepEqual(appearanceA, appearanceB);
  assert.equal(appearanceA.paperColor, 'canary');
  assert.equal(appearanceA.pinColor, 'crimson');

  assert.equal(getCategoryPaperColor('Work'), 'canary');
  assert.equal(getCategoryPaperColor('Engineering'), 'sky');
  assert.equal(getCategoryPaperColor('Design'), 'lavender');
  assert.equal(getCategoryPaperColor('Personal'), 'sage');
  assert.equal(
    getCategoryPaperColor('Marketing', ['Work', 'Engineering', 'Design', 'Personal', 'Marketing', 'Finance']),
    'peach',
  );
  assert.equal(
    getCategoryPaperColor('Finance', ['Work', 'Engineering', 'Design', 'Personal', 'Marketing', 'Finance']),
    'rose',
  );

  const designAppearance = getTaskPaperAppearance({ ...taskHigh, category: 'Design' });
  assert.equal(designAppearance.paperColor, 'lavender');

  const doneAppearance = getTaskPaperAppearance({ ...taskHigh, completed: true });
  assert.equal(doneAppearance.paperColor, 'canary');
  assert.equal(doneAppearance.pinColor, 'emerald');
  assert.equal(doneAppearance.tiltClass, 'rotate-0');

  const msg = createChatMessageRecord(
    {
      channelType: 'task',
      taskId: 'paper_1',
      taskTitle: 'Finalize sprint board',
      senderName: 'Samira Chen',
      body: 'Specs look ready for handoff!',
    },
    BASE_DATE,
    'msg_p1',
  );
  const latestMap = getLatestMessageByTask([msg]);
  assert.equal(latestMap.paper_1?.id, 'msg_p1');

  const personaWithMsg = buildTaskTeamPersona(taskHigh, latestMap.paper_1 ?? null, BASE_DATE);
  assert.equal(personaWithMsg.initials, 'AR');
  assert.equal(personaWithMsg.senderLabel, 'Task · Finalize sprint board');
  assert.match(personaWithMsg.voiceLine, /Samira Chen: "Specs look ready for handoff!"/);

  const unassignedTask = createTask({ title: 'Draft notes' }, BASE_DATE, 'paper_2');
  const unassignedPersona = buildTaskTeamPersona(unassignedTask, null, BASE_DATE);
  assert.equal(unassignedPersona.initials, 'DN');
  assert.match(unassignedPersona.voiceLine, /claim or assign/i);
});

test('board sound engine synthesizes subtle pin click and paper rustle sounds and respects mute and cooldown', () => {
  assert.equal(resolveToggleSoundEvent(true), 'toggle-complete');
  assert.equal(resolveToggleSoundEvent(false), 'toggle-reopen');

  const events: BoardSoundEvent[] = ['add', 'pin', 'toggle-complete', 'toggle-reopen'];
  for (const evt of events) {
    const preset = SOUND_PRESETS[evt];
    assert.ok(preset.thudGain > 0 && preset.thudGain <= 0.12);
    assert.ok(preset.clickGain > 0 && preset.clickGain <= 0.12);
    assert.ok(preset.rustleGain > 0 && preset.rustleGain <= 0.12);
    assert.ok(preset.rustleDurationSec > 0.05 && preset.rustleDurationSec <= 0.25);
  }

  let oscillatorStarts = 0;
  let bufferStarts = 0;
  let filterBandpasses = 0;
  let resumed = 0;
  let createdCount = 0;
  let fakeNowMs = 1000;

  const mockParam = () => ({
    setValueAtTime: () => {},
    exponentialRampToValueAtTime: () => {},
  });

  const createMockCtx = (): AudioContextLike => {
    createdCount += 1;
    return {
      currentTime: 0.5,
      sampleRate: 44100,
      state: 'suspended',
      destination: { connect: () => {} },
      resume: async () => {
        resumed += 1;
      },
      createGain: () => ({
        gain: mockParam(),
        connect: () => {},
      }),
      createOscillator: () => ({
        type: 'sine',
        frequency: mockParam(),
        connect: () => {},
        start: () => {
          oscillatorStarts += 1;
        },
        stop: () => {},
      }),
      createBiquadFilter: () => {
        const filter = {
          type: 'lowpass' as BiquadFilterType,
          frequency: mockParam(),
          Q: { value: 1 },
          connect: () => {},
        };
        return new Proxy(filter, {
          set(target, prop, value) {
            if (prop === 'type' && value === 'bandpass') {
              filterBandpasses += 1;
            }
            (target as Record<string | symbol, unknown>)[prop] = value;
            return true;
          },
        });
      },
      createBuffer: (_channels, length) => {
        const arr = new Float32Array(length);
        return {
          getChannelData: () => arr,
        };
      },
      createBufferSource: () => ({
        buffer: null,
        connect: () => {},
        start: () => {
          bufferStarts += 1;
        },
        stop: () => {},
      }),
    };
  };

  const engine = createBoardSoundEngine({
    createContext: createMockCtx,
    nowMs: () => fakeNowMs,
    minIntervalMs: 50,
  });

  // Muted mode does not create AudioContext or play audio
  assert.equal(engine.play('add', false), false);
  assert.equal(createdCount, 0);

  // Enabled mode creates context, resumes, and triggers thud + click + paper rustle
  assert.equal(engine.play('add', true), true);
  assert.equal(createdCount, 1);
  assert.equal(resumed, 1);
  assert.equal(oscillatorStarts, 2);
  assert.equal(bufferStarts, 1);
  assert.equal(filterBandpasses, 1);

  // Rapid trigger inside 50ms cooldown is suppressed
  fakeNowMs += 20;
  assert.equal(engine.play('pin', true), false);
  assert.equal(oscillatorStarts, 2);

  // Trigger after cooldown reuses existing context and plays toggle-complete sound
  fakeNowMs += 60;
  assert.equal(engine.play(resolveToggleSoundEvent(true), true), true);
  assert.equal(createdCount, 1);
  assert.equal(oscillatorStarts, 4);
  assert.equal(bufferStarts, 2);
});

test('archive helpers move completed tasks to Archive, preserve history & reminders exclusion, filter, restore, and clear cleanly', () => {
  const activeWithReminder = createTask(
    {
      title: 'Active task',
      category: 'Work',
      priority: 'high',
      reminderAt: '2026-11-24T10:00',
    },
    BASE_DATE,
    'ar_active',
  );
  const completed1 = {
    ...createTask(
      { title: 'Q4 roadmap deck', category: 'Engineering', notes: 'Slides finalized' },
      BASE_DATE,
      'ar_done1',
    ),
    completed: true,
    completedAt: '2026-11-23T15:00:00.000Z',
  };
  const completed2 = {
    ...createTask(
      { title: 'Brand guideline sync', category: 'Design', assigneeName: 'Samira Chen' },
      BASE_DATE,
      'ar_done2',
    ),
    completed: true,
    completedAt: '2026-11-23T16:00:00.000Z',
  };

  // Single archive marks completed & sets archivedAt
  const afterSingle = archiveTask(
    [activeWithReminder, completed1, completed2],
    'ar_done1',
    new Date('2026-11-24T09:00:00.000Z'),
  );
  assert.deepEqual(
    getBoardTasks(afterSingle).map((t) => t.id),
    ['ar_active', 'ar_done2'],
  );
  assert.deepEqual(
    getArchivedTasks(afterSingle).map((t) => t.id),
    ['ar_done1'],
  );
  assert.equal(afterSingle.find((t) => t.id === 'ar_done1')?.archivedAt, '2026-11-24T09:00:00.000Z');

  // clearCompletedTasks removes completed board tasks while preserving archived tasks
  const afterClearBoard = clearCompletedTasks(afterSingle);
  assert.deepEqual(
    afterClearBoard.map((t) => t.id),
    ['ar_active', 'ar_done1'],
  );

  // archiveCompletedTasks archives only completed non-archived items
  const afterArchiveAll = archiveCompletedTasks(
    afterSingle,
    new Date('2026-11-24T10:00:00.000Z'),
  );
  assert.deepEqual(
    getBoardTasks(afterArchiveAll).map((t) => t.id),
    ['ar_active'],
  );
  assert.deepEqual(
    getArchivedTasks(afterArchiveAll).map((t) => t.id),
    ['ar_done2', 'ar_done1'],
  );

  // batchArchiveTasks skips active items even if selected
  const afterBatch = batchArchiveTasks(
    [activeWithReminder, completed1, completed2],
    ['ar_active', 'ar_done2'],
    new Date('2026-11-24T11:00:00.000Z'),
  );
  assert.equal(afterBatch.find((t) => t.id === 'ar_active')?.archived, false);
  assert.equal(afterBatch.find((t) => t.id === 'ar_done2')?.archived, true);

  // Reminders skip archived tasks even if somehow not completed
  const archivedReminderTask = {
    ...createTask(
      { title: 'Archived reminder', reminderAt: '2026-11-24T10:00' },
      BASE_DATE,
      'ar_rem',
    ),
    archived: true,
  };
  const reminderCheckNow = new Date(2026, 10, 24, 10, 0, 0);
  assert.deepEqual(
    findDueRemindersToNotify([archivedReminderTask], reminderCheckNow, new Set()),
    [],
  );
  assert.equal(
    findNextReminderDelayMs([archivedReminderTask], reminderCheckNow, new Set()),
    null,
  );

  // Filtering archived tasks by category and search query
  const archivedOnly = getArchivedTasks(afterArchiveAll);
  assert.deepEqual(
    filterArchivedTasks(archivedOnly, 'Design', '').map((t) => t.id),
    ['ar_done2'],
  );
  assert.deepEqual(
    filterArchivedTasks(archivedOnly, 'All', 'roadmap').map((t) => t.id),
    ['ar_done1'],
  );
  assert.deepEqual(
    filterArchivedTasks(archivedOnly, 'All', 'samira').map((t) => t.id),
    ['ar_done2'],
  );

  // Analytics completion history still counts archived completed tasks
  const history = buildCompletionHistory30Days(afterArchiveAll, new Date(2026, 10, 24, 15, 0, 0));
  const nov23 = history.find((p) => p.date === '2026-11-23');
  assert.equal(nov23?.completed, 2);

  // Restore moves task back to board and clears archivedAt while keeping completed status
  const afterRestore = restoreArchivedTask(afterArchiveAll, 'ar_done1');
  assert.equal(afterRestore.find((t) => t.id === 'ar_done1')?.archived, false);
  assert.equal(afterRestore.find((t) => t.id === 'ar_done1')?.archivedAt, null);
  assert.equal(afterRestore.find((t) => t.id === 'ar_done1')?.completed, true);
  assert.deepEqual(
    getBoardTasks(afterRestore).map((t) => t.id),
    ['ar_active', 'ar_done1'],
  );

  // clearArchivedTasks empties archive without touching board tasks
  const afterClearArchive = clearArchivedTasks(afterRestore);
  assert.deepEqual(
    afterClearArchive.map((t) => t.id),
    ['ar_active', 'ar_done1'],
  );
});



