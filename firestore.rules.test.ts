import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import blueprint from './firebase-blueprint.json';
import {
  BLUEPRINT_LIMITS,
  buildValidatedAuditLogPayload,
  buildValidatedTaskPayload,
  buildValidatedTeamMessagePayload,
  buildValidatedUserProfilePayload,
  isValidFirestoreId,
  sanitizeReminderAt,
} from './src/utils/blueprintSanitizer';
import { createTask } from './src/utils/taskLogic';

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(RULES_PATH, 'utf8');

test('firestore.rules covers every collection declared in firebase-blueprint.json with default-deny catch-all', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);

  const blueprintPaths = Object.keys(blueprint.firestore);
  for (const collectionPath of blueprintPaths) {
    const cleanMatch = collectionPath.replace(/^\//, '');
    assert.ok(
      rulesText.includes(`match /${cleanMatch}`),
      `Missing match block for ${collectionPath} in firestore.rules`,
    );
  }
});

test('firestore.rules enforces Eight Pillars & Dirty Dozen security invariants', () => {
  // 1 & 4: Verified email required for all standard writes and bootstrapped admin
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /request\.auth\.token\.email == 'manzarihamza760@gmail\.com'/);

  // 2 & 3: Self-signup cannot escalate role; non-admin profile updates restrict affectedKeys
  assert.match(rulesText, /incoming\(\)\.role == 'member' \|\| isBootstrappedAdmin\(\)/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly\(\['displayName', 'photoURL', 'updatedAt'\]\)/);

  // 5 & 6: PII isolation & secure list queries evaluating resource.data
  assert.match(rulesText, /allow list: if isVerified\(\) && \(resource\.data\.uid == request\.auth\.uid \|\| isAdmin\(\)\)/);
  assert.match(rulesText, /allow list: if isVerified\(\) && \(resource\.data\.ownerId == request\.auth\.uid \|\| isAdmin\(\)\)/);

  // 8: Path variable hardening & size limits synchronized with blueprint
  assert.match(rulesText, /isValidId\(/);
  assert.match(rulesText, /data\.title\.size\(\) <= 160/);
  assert.match(rulesText, /data\.notes\.size\(\) <= 1000/);

  // 9 & 10: Temporal integrity & immutable ownerId/createdAt
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);

  // 11: Suspended user blocked from task/category writes
  assert.match(rulesText, /\.data\.status == 'active'/);

  // 12: Immutable audit logs
  assert.match(rulesText, /match \/adminLogs\/\{logId\}[\s\S]*allow update, delete: if false;/);
});

test('blueprintSanitizer rejects malformed IDs, invalid emails, and enforces maxLength truncation', () => {
  assert.equal(isValidFirestoreId('bad/id'), false);
  assert.equal(isValidFirestoreId('a'.repeat(129)), false);
  assert.equal(isValidFirestoreId('task_123-abc'), true);

  const longTask = createTask({ title: 'Short', notes: 'x'.repeat(1500) }, new Date(), 't_ok');
  const sanitized = buildValidatedTaskPayload(
    { ...longTask, dueDate: 'not-a-date', reminderAt: '2026-11-24T14:30' },
    'uid_123',
    'user@example.com',
    0,
  );
  assert.equal(sanitized.notes.length, BLUEPRINT_LIMITS.notesMaxLength);
  assert.equal(sanitized.dueDate, '');
  assert.equal(sanitized.reminderAt, '2026-11-24T14:30');
  assert.equal(sanitizeReminderAt('invalid-reminder'), '');
  assert.match(rulesText, /reminderAt/);

  assert.throws(() =>
    buildValidatedUserProfilePayload({
      uid: 'uid_1',
      email: 'not-an-email',
      displayName: 'Test',
      photoURL: '',
      role: 'member',
      status: 'active',
    }),
  );

  assert.throws(() =>
    buildValidatedAuditLogPayload({
      id: 'bad/log',
      actorUid: 'uid_1',
      actorEmail: 'admin@example.com',
      action: 'grant_admin',
      targetType: 'user',
      targetId: 'uid_2',
      summary: 'Granted admin',
    }),
  );

  // Team & Collaborator security invariants
  assert.match(rulesText, /isTaskCollaborator\(/);
  assert.match(rulesText, /collaboratorEmails\.size\(\) <= 10/);
  assert.match(rulesText, /match \/teamMembers\/\{memberId\}/);

  // Team Chat security invariants
  assert.match(rulesText, /isValidTeamMessage\(/);
  assert.match(rulesText, /match \/teamMessages\/\{messageId\}/);
  assert.match(rulesText, /data\.channelType in \['all', 'task'\]/);
  assert.match(rulesText, /incoming\(\)\.senderId == request\.auth\.uid/);
  assert.match(rulesText, /incoming\(\)\.senderEmail == request\.auth\.token\.email/);
  assert.match(rulesText, /match \/teamMessages\/\{messageId\}[\s\S]*allow update: if false;/);

  const validAllMsg = buildValidatedTeamMessagePayload({
    id: 'msg_1',
    workspaceOwnerId: 'uid_owner',
    senderId: 'uid_owner',
    senderName: 'Alex Rivera',
    senderEmail: 'ALEX@docket.team',
    channelType: 'all',
    taskId: 'ignored_when_all',
    taskTitle: 'ignored',
    body: '  Daily standup ready!  ',
    participantEmails: ['someone@docket.team'],
  });
  assert.equal(validAllMsg.taskId, '');
  assert.equal(validAllMsg.taskTitle, '');
  assert.deepEqual(validAllMsg.participantEmails, []);
  assert.equal(validAllMsg.senderEmail, 'alex@docket.team');
  assert.equal(validAllMsg.body, 'Daily standup ready!');

  assert.throws(() =>
    buildValidatedTeamMessagePayload({
      id: 'msg_2',
      workspaceOwnerId: 'uid_owner',
      senderId: 'uid_owner',
      senderName: 'Alex',
      senderEmail: 'alex@docket.team',
      channelType: 'task',
      taskId: '',
      taskTitle: 'Task Title',
      body: 'Hello',
      participantEmails: [],
    }),
  );

  assert.throws(() =>
    buildValidatedTeamMessagePayload({
      id: 'msg_3',
      workspaceOwnerId: 'uid_owner',
      senderId: 'uid_owner',
      senderName: 'Alex',
      senderEmail: 'alex@docket.team',
      channelType: 'all',
      taskId: '',
      taskTitle: '',
      body: '   ',
      participantEmails: [],
    }),
  );

  // Archive storage schema & security rules invariants
  assert.match(rulesText, /'archived'/);
  assert.match(rulesText, /'archivedAt'/);
  assert.match(rulesText, /data\.archived is bool/);

  const archivedTask = buildValidatedTaskPayload(
    {
      ...longTask,
      completed: true,
      archived: true,
      archivedAt: '2026-11-26T12:00:00.000Z-extra-padding-chars',
    },
    'uid_123',
    'user@example.com',
    0,
  );
  assert.equal(archivedTask.archived, true);
  assert.equal(
    archivedTask.archivedAt.length,
    BLUEPRINT_LIMITS.archivedAtMaxLength,
  );
});
