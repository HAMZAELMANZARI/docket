import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bell, Users, X } from 'lucide-react';
import type {
  Task,
  TaskCategory,
  TaskPriority,
  TaskRepeatFrequency,
  TeamMember,
  UpdateTaskInput,
} from '../types/task';
import { getTodayIsoDate } from '../utils/storage';
import {
  combineReminderDateAndTime,
  parseCollaboratorEmailsInput,
  splitReminderDateAndTime,
  TASK_REPEAT_OPTIONS,
  validateTaskTitle,
} from '../utils/taskLogic';

interface EditTaskModalProps {
  task: Task | null;
  categories: readonly string[];
  teamMembers: readonly TeamMember[];
  onClose: () => void;
  onSave: (id: string, patch: UpdateTaskInput) => void;
}

export function EditTaskModal({
  task,
  categories,
  teamMembers,
  onClose,
  onSave,
}: EditTaskModalProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [category, setCategory] = useState<TaskCategory>('Work');
  const [dueDate, setDueDate] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [repeat, setRepeat] = useState<TaskRepeatFrequency>('none');
  const [assigneeId, setAssigneeId] = useState('');
  const [responsibility, setResponsibility] = useState('');
  const [collaboratorsInput, setCollaboratorsInput] = useState('');
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setNotes(task.notes);
      setPriority(task.priority);
      setCategory(task.category);
      setDueDate(task.dueDate ?? '');
      const rem = splitReminderDateAndTime(task.reminderAt);
      setReminderDate(rem.date);
      setReminderTime(rem.time);
      setRepeat(task.repeat ?? 'none');
      setAssigneeId(task.assigneeId ?? '');
      setResponsibility(task.responsibility ?? '');
      setCollaboratorsInput((task.collaboratorEmails ?? []).join(', '));
      setCompleted(task.completed);
      setError(null);
      requestAnimationFrame(() => {
        titleInputRef.current?.focus();
      });
    }
  }, [task]);

  useEffect(() => {
    if (!task) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [task, onClose]);

  if (!task) return null;

  const handleReminderDateChange = (nextDate: string) => {
    setReminderDate(nextDate);
    if (nextDate && !reminderTime) {
      setReminderTime('09:00');
    } else if (!nextDate) {
      setReminderTime('');
    }
  };

  const handleReminderTimeChange = (nextTime: string) => {
    setReminderTime(nextTime);
    if (nextTime && !reminderDate) {
      setReminderDate(dueDate || getTodayIsoDate());
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validation = validateTaskTitle(title);
    if (!validation.valid) {
      setError(validation.error);
      titleInputRef.current?.focus();
      return;
    }

    const nextReminderAt = combineReminderDateAndTime(
      reminderDate,
      reminderTime,
      dueDate || getTodayIsoDate(),
    );

    const selectedMember = teamMembers.find((m) => m.id === assigneeId) ?? null;

    onSave(task.id, {
      title: validation.normalizedTitle,
      notes,
      priority,
      category,
      dueDate: dueDate || null,
      reminderAt: nextReminderAt,
      repeat,
      assigneeId: selectedMember ? selectedMember.id : null,
      assigneeName: selectedMember ? selectedMember.name : null,
      assigneeEmail: selectedMember ? selectedMember.email : null,
      responsibility: responsibility.trim() ? responsibility.trim().slice(0, 80) : null,
      collaboratorEmails: parseCollaboratorEmailsInput(collaboratorsInput),
      completed,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-task-heading"
    >
      <div
        className="fixed inset-0 bg-slate-900/40 dark:bg-black/65"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <h2
            id="edit-task-heading"
            className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Edit Task
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit dialog"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="edit-task-title"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Title
            </label>
            <input
              ref={titleInputRef}
              id="edit-task-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={error ? 'edit-task-error' : undefined}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
            />
            {error && (
              <p
                id="edit-task-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400"
              >
                {error}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-task-notes"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Notes
            </label>
            <textarea
              id="edit-task-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add details, links, or next steps..."
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-task-priority"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Priority
              </label>
              <select
                id="edit-task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-task-category"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Category
              </label>
              <select
                id="edit-task-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="edit-task-due"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Due date
                </label>
                {dueDate && (
                  <button
                    type="button"
                    onClick={() => setDueDate('')}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                id="edit-task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="edit-task-repeat"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Repeat
              </label>
              <select
                id="edit-task-repeat"
                value={repeat}
                onChange={(e) => setRepeat(e.target.value as TaskRepeatFrequency)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
              >
                {TASK_REPEAT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                <Bell className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span>Reminder</span>
              </span>
              {(reminderDate || reminderTime) && (
                <button
                  type="button"
                  data-testid="clear-reminder-btn"
                  onClick={() => {
                    setReminderDate('');
                    setReminderTime('');
                  }}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                >
                  Clear reminder
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-task-reminder-date"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Reminder date
                </label>
                <input
                  id="edit-task-reminder-date"
                  type="date"
                  value={reminderDate}
                  onChange={(e) => handleReminderDateChange(e.target.value)}
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-task-reminder-time"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Reminder time
                </label>
                <input
                  id="edit-task-reminder-time"
                  type="time"
                  value={reminderTime}
                  onChange={(e) => handleReminderTimeChange(e.target.value)}
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3.5 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
              <Users className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <span>Team &amp; Responsibility</span>
            </span>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-task-assignee"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Assignee
                </label>
                <select
                  id="edit-task-assignee"
                  value={assigneeId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setAssigneeId(nextId);
                    const member = teamMembers.find((m) => m.id === nextId);
                    if (member && !responsibility.trim()) {
                      setResponsibility(member.responsibility);
                    }
                  }}
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Unassigned</option>
                  {teamMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} ({member.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="edit-task-responsibility"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Responsibility scope
                </label>
                <input
                  id="edit-task-responsibility"
                  type="text"
                  maxLength={80}
                  value={responsibility}
                  onChange={(e) => setResponsibility(e.target.value)}
                  placeholder="e.g., API sign-off & QA"
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-task-collaborators"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Shared collaborator emails (comma-separated)
              </label>
              <input
                id="edit-task-collaborators"
                type="text"
                value={collaboratorsInput}
                onChange={(e) => setCollaboratorsInput(e.target.value)}
                placeholder="alex@docket.team, samira@docket.team"
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <input
              id="edit-task-completed"
              type="checkbox"
              checked={completed}
              onChange={(e) => setCompleted(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-blue-600 focus:ring-blue-600"
            />
            <label
              htmlFor="edit-task-completed"
              className="text-sm font-medium text-slate-700 dark:text-slate-300 select-none"
            >
              Mark as completed
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
