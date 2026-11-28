import { useCallback, useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { ChevronDown, ChevronUp, Mic, MicOff, Plus, X } from 'lucide-react';
import { useSpeechToText } from '../hooks/useSpeechToText';
import type {
  CreateTaskInput,
  TaskCategory,
  TaskPriority,
  TaskRepeatFrequency,
  TeamMember,
} from '../types/task';
import { getTodayIsoDate } from '../utils/storage';
import {
  combineReminderDateAndTime,
  mergeVoiceTranscript,
  parseCollaboratorEmailsInput,
  TASK_REPEAT_OPTIONS,
  validateTaskTitle,
} from '../utils/taskLogic';

interface TaskComposerProps {
  inputRef: RefObject<HTMLInputElement | null>;
  categories: readonly string[];
  teamMembers: readonly TeamMember[];
  defaultCategory: TaskCategory;
  onAddTask: (input: CreateTaskInput) => void;
  onClose?: () => void;
}

export function TaskComposer({
  inputRef,
  categories,
  teamMembers,
  defaultCategory,
  onAddTask,
  onClose,
}: TaskComposerProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [category, setCategory] = useState<TaskCategory>(defaultCategory);

  useEffect(() => {
    setCategory(defaultCategory);
  }, [defaultCategory]);

  const [repeat, setRepeat] = useState<TaskRepeatFrequency>('none');
  const [dueDate, setDueDate] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [responsibility, setResponsibility] = useState('');
  const [collaboratorsInput, setCollaboratorsInput] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const voiceBaseTitleRef = useRef('');

  const handleVoiceTranscript = useCallback((transcript: string) => {
    setTitle(mergeVoiceTranscript(voiceBaseTitleRef.current, transcript, 160));
    setError(null);
  }, []);

  const {
    isSupported: isSpeechSupported,
    isListening,
    voiceError,
    stopListening,
    toggleListening,
    clearVoiceError,
  } = useSpeechToText({
    onTranscript: handleVoiceTranscript,
  });

  const handleToggleVoice = () => {
    setError(null);
    if (!isListening) {
      voiceBaseTitleRef.current = title;
    }
    toggleListening();
    inputRef.current?.focus();
  };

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
    if (isListening) {
      stopListening();
    }
    const validation = validateTaskTitle(title);
    if (!validation.valid) {
      setError(validation.error);
      inputRef.current?.focus();
      return;
    }

    const reminderAt = combineReminderDateAndTime(
      reminderDate,
      reminderTime,
      dueDate || getTodayIsoDate(),
    );

    const selectedMember = teamMembers.find((m) => m.id === assigneeId) ?? null;

    onAddTask({
      title: validation.normalizedTitle,
      notes,
      priority,
      category,
      dueDate: dueDate || null,
      reminderAt,
      repeat,
      assigneeId: selectedMember ? selectedMember.id : null,
      assigneeName: selectedMember ? selectedMember.name : null,
      assigneeEmail: selectedMember ? selectedMember.email : null,
      responsibility: responsibility.trim() ? responsibility.trim().slice(0, 80) : null,
      collaboratorEmails: parseCollaboratorEmailsInput(collaboratorsInput),
    });

    setTitle('');
    setNotes('');
    setPriority('medium');
    setRepeat('none');
    setDueDate('');
    setReminderDate('');
    setReminderTime('');
    setAssigneeId('');
    setResponsibility('');
    setCollaboratorsInput('');
    setError(null);
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
      aria-label="Add new task"
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1 min-w-0">
            <label htmlFor="new-task-title" className="sr-only">
              Task title
            </label>
            <input
              ref={inputRef}
              id="new-task-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
                if (voiceError) clearVoiceError();
              }}
              placeholder={
                isListening
                  ? 'Listening... speak your task title'
                  : 'Add a task (e.g., Prepare sprint demo notes)...'
              }
              aria-invalid={error || voiceError ? 'true' : 'false'}
              aria-describedby={error || voiceError ? 'new-task-error' : undefined}
              className={`w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pl-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none ${
                !title && !isListening ? 'pr-11 sm:pr-18' : 'pr-11'
              }`}
            />
            {!title && !isListening && (
              <kbd
                aria-hidden="true"
                className="pointer-events-none hidden sm:inline-flex absolute right-10.5 top-1/2 -translate-y-1/2 items-center justify-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-400 dark:text-slate-500"
              >
                N
              </kbd>
            )}
            <button
              type="button"
              data-testid="voice-input-toggle"
              onClick={handleToggleVoice}
              aria-label={isListening ? 'Stop voice recording' : 'Start voice recording'}
              aria-pressed={isListening}
              title={
                !isSpeechSupported
                  ? 'Voice input is unavailable in this browser'
                  : isListening
                    ? 'Stop voice recording'
                    : 'Add task by voice'
              }
              className={`absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                isListening
                  ? 'bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 ring-1 ring-red-300 dark:ring-red-800'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="h-4 w-4" aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-red-600 dark:bg-red-400 animate-pulse"
                  />
                </>
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label htmlFor="new-task-priority" className="sr-only">
              Priority
            </label>
            <select
              id="new-task-priority"
              aria-label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="h-10 flex-1 min-w-[110px] sm:flex-none rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 sm:px-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
            >
              <option value="high">High priority</option>
              <option value="medium">Medium priority</option>
              <option value="low">Low priority</option>
            </select>

            <label htmlFor="new-task-category" className="sr-only">
              Category
            </label>
            <select
              id="new-task-category"
              aria-label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              className="h-10 flex-1 min-w-[100px] sm:flex-none rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 sm:px-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <label htmlFor="new-task-repeat" className="sr-only">
              Repeat
            </label>
            <select
              id="new-task-repeat"
              aria-label="Repeat"
              value={repeat}
              onChange={(e) => setRepeat(e.target.value as TaskRepeatFrequency)}
              className="h-10 flex-1 min-w-[100px] sm:flex-none rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 sm:px-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
            >
              {TASK_REPEAT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowDetails((prev) => !prev)}
              aria-expanded={showDetails}
              className="inline-flex h-10 items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/70 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>Details</span>
              {showDetails ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="submit"
              className="inline-flex h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md bg-blue-600 px-4 text-xs sm:text-sm font-medium text-white hover:bg-blue-700 active:bg-blue-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Task</span>
            </button>

            {onClose && (
              <button
                type="button"
                data-testid="close-composer-btn"
                onClick={() => {
                  if (isListening) {
                    stopListening();
                  }
                  onClose();
                }}
                aria-label="Close new task form"
                title="Close"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/70 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {isListening && (
        <p
          data-testid="voice-listening-status"
          aria-live="polite"
          className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-red-600 dark:text-red-400"
        >
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-red-600 dark:bg-red-400 animate-pulse"
          />
          <span>Listening... Speak your task title, then click the microphone to stop.</span>
        </p>
      )}

      {(error || voiceError) && (
        <p
          id="new-task-error"
          role="alert"
          className="mt-2 text-xs font-medium text-red-600 dark:text-red-400"
        >
          {error ?? voiceError}
        </p>
      )}

      {showDetails && (
        <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 dark:border-slate-800 pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <label
              htmlFor="new-task-notes"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Notes
            </label>
            <input
              id="new-task-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional context..."
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="new-task-due"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Due date
            </label>
            <input
              id="new-task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="new-task-reminder-date"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Reminder date
            </label>
            <input
              id="new-task-reminder-date"
              type="date"
              value={reminderDate}
              onChange={(e) => handleReminderDateChange(e.target.value)}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="new-task-reminder-time"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Reminder time
            </label>
            <input
              id="new-task-reminder-time"
              type="time"
              value={reminderTime}
              onChange={(e) => handleReminderTimeChange(e.target.value)}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-task-assignee"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Assignee
            </label>
            <select
              id="new-task-assignee"
              value={assigneeId}
              onChange={(e) => {
                const nextId = e.target.value;
                setAssigneeId(nextId);
                const member = teamMembers.find((m) => m.id === nextId);
                if (member && !responsibility.trim()) {
                  setResponsibility(member.responsibility);
                }
              }}
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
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
              htmlFor="new-task-responsibility"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Responsibility scope
            </label>
            <input
              id="new-task-responsibility"
              type="text"
              maxLength={80}
              value={responsibility}
              onChange={(e) => setResponsibility(e.target.value)}
              placeholder="e.g., QA review"
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="new-task-collaborators"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Collaborator emails (comma-separated)
            </label>
            <input
              id="new-task-collaborators"
              type="text"
              value={collaboratorsInput}
              onChange={(e) => setCollaboratorsInput(e.target.value)}
              placeholder="alex@docket.team, samira@docket.team"
              className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
            />
          </div>
        </div>
      )}
    </form>
  );
}
