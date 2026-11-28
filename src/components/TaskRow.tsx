import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Archive,
  Bell,
  BellRing,
  Check,
  GripVertical,
  Maximize2,
  Megaphone,
  MessageSquare,
  Pencil,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { Task, TeamChatMessage, TeamMember } from '../types/task';
import {
  buildTaskTeamPersona,
  formatDueDate,
  formatReminderDisplay,
  formatRepeatLabel,
  getTaskPaperAppearance,
  isDueOverdue,
  type TaskPaperColorKey,
  type TaskPinColorKey,
} from '../utils/taskLogic';

interface TaskRowProps {
  task: Task;
  index?: number;
  categories?: readonly string[];
  todayIsoDate: string;
  now: Date;
  bulkMode: boolean;
  isSelected: boolean;
  isDragging: boolean;
  isDropTarget: boolean;
  isNewlyAdded?: boolean;
  isCollaboratorOnly?: boolean;
  chatCount?: number;
  latestChatMessage?: TeamChatMessage | null;
  teamMembers: readonly TeamMember[];
  onToggleSelect: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onFocus: (taskId: string) => void;
  onOpenChat: (taskId: string) => void;
  onQuickAssign: (taskId: string, memberId: string) => void;
  onPostTaskTeamCheckin: (
    task: Task,
    body: string,
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onDragStart: (id: string) => void;
  onDragOver: (id: string) => void;
  onDrop: (targetId: string) => void;
  onDragEnd: () => void;
  onMoveByOffset: (id: string, offset: -1 | 1) => void;
  onPinClick?: (id: string) => void;
  onArchive?: (id: string) => void;
}

const PAPER_STYLES: Record<
  TaskPaperColorKey,
  { surface: string; fold: string; innerRule: string; avatar: string }
> = {
  canary: {
    surface: 'bg-[#fef6cf] border-[#e6d687] text-stone-900',
    fold: 'border-b-[#e6d687] border-r-[#182420]',
    innerRule: 'border-stone-900/10',
    avatar: 'bg-amber-200/80 border-amber-400/60 text-stone-900',
  },
  sky: {
    surface: 'bg-[#e3f1ff] border-[#b6d5f2] text-slate-900',
    fold: 'border-b-[#b6d5f2] border-r-[#182420]',
    innerRule: 'border-slate-900/10',
    avatar: 'bg-sky-200/80 border-sky-400/60 text-slate-900',
  },
  sage: {
    surface: 'bg-[#e1f6e8] border-[#b3dfc1] text-emerald-950',
    fold: 'border-b-[#b3dfc1] border-r-[#182420]',
    innerRule: 'border-emerald-950/10',
    avatar: 'bg-emerald-200/80 border-emerald-400/60 text-emerald-950',
  },
  rose: {
    surface: 'bg-[#ffe7eb] border-[#f0c0ca] text-rose-950',
    fold: 'border-b-[#f0c0ca] border-r-[#182420]',
    innerRule: 'border-rose-950/10',
    avatar: 'bg-rose-200/80 border-rose-400/60 text-rose-950',
  },
  lavender: {
    surface: 'bg-[#efe9ff] border-[#cbbcf2] text-indigo-950',
    fold: 'border-b-[#cbbcf2] border-r-[#182420]',
    innerRule: 'border-indigo-950/10',
    avatar: 'bg-violet-200/80 border-violet-400/60 text-indigo-950',
  },
  peach: {
    surface: 'bg-[#ffebd8] border-[#f0c7a3] text-stone-900',
    fold: 'border-b-[#f0c7a3] border-r-[#182420]',
    innerRule: 'border-stone-900/10',
    avatar: 'bg-orange-200/80 border-orange-400/60 text-stone-900',
  },
};

const PIN_PALETTE: Record<
  TaskPinColorKey,
  { outer: string; inner: string; rim: string }
> = {
  crimson: { outer: '#dc2626', inner: '#f87171', rim: '#991b1b' },
  amber: { outer: '#d97706', inner: '#fbbf24', rim: '#92400e' },
  cobalt: { outer: '#2563eb', inner: '#60a5fa', rim: '#1e40af' },
  emerald: { outer: '#16a34a', inner: '#4ade80', rim: '#166534' },
};

const PRIORITY_CONFIG: Record<
  Task['priority'],
  { label: string; textClass: string; dotClass: string }
> = {
  high: {
    label: 'High priority',
    textClass: 'text-red-800 font-semibold',
    dotClass: 'bg-red-600',
  },
  medium: {
    label: 'Medium priority',
    textClass: 'text-amber-900 font-medium',
    dotClass: 'bg-amber-600',
  },
  low: {
    label: 'Low priority',
    textClass: 'text-slate-700',
    dotClass: 'bg-slate-500',
  },
};

function PinnedTwineGraphic({
  pinColor,
  isNewlyAdded = false,
  isTapped = false,
  onClick,
}: {
  pinColor: TaskPinColorKey;
  isNewlyAdded?: boolean;
  isTapped?: boolean;
  onClick?: () => void;
}) {
  const palette = PIN_PALETTE[pinColor];
  const animateTack = isNewlyAdded || isTapped;
  return (
    <button
      type="button"
      tabIndex={-1}
      data-testid="task-pin"
      data-pin-animated={isNewlyAdded ? 'added' : isTapped ? 'tapped' : 'idle'}
      aria-hidden="true"
      onClick={onClick}
      className={`pin-anchor absolute left-1/2 -top-3.5 z-10 flex flex-col items-center cursor-pointer bg-transparent border-0 p-0 focus:outline-none ${
        animateTack ? 'pin-tack-animate' : ''
      }`}
    >
      <svg
        width="54"
        height="34"
        viewBox="0 0 54 34"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)] transition-[filter] duration-200 group-hover/paper:drop-shadow-[0_6px_6px_rgba(0,0,0,0.55)]"
      >
        {/* Twine cord tied around the pin shaft */}
        <path
          d="M11 23C16 19 22 18 27 18C32 18 38 19 43 23"
          stroke="#78716c"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M20 26C22 22 25 19 27 18C29 19 32 22 34 26"
          stroke="#57534e"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Pin cast shadow on paper */}
        <ellipse cx="29.5" cy="19.5" rx="6.5" ry="3" fill="rgba(15,23,42,0.22)" />
        {/* Steel needle entering paper */}
        <path d="M27 14L27 21" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" />
        {/* Push-pin collar and dome */}
        <circle cx="27" cy="11.5" r="8.2" fill={palette.rim} />
        <circle cx="27" cy="10.2" r="7.5" fill={palette.outer} />
        <circle cx="24.8" cy="8.2" r="2.6" fill={palette.inner} opacity="0.85" />
      </svg>
    </button>
  );
}

export function TaskRow({
  task,
  index = 0,
  categories,
  todayIsoDate,
  now,
  bulkMode,
  isSelected,
  isDragging,
  isDropTarget,
  isNewlyAdded = false,
  isCollaboratorOnly = false,
  chatCount = 0,
  latestChatMessage = null,
  teamMembers,
  onToggleSelect,
  onToggleComplete,
  onEdit,
  onDelete,
  onFocus,
  onOpenChat,
  onQuickAssign,
  onPostTaskTeamCheckin,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMoveByOffset,
  onPinClick,
  onArchive,
}: TaskRowProps) {
  const formattedDue = formatDueDate(task.dueDate);
  const overdue = isDueOverdue(task.dueDate, task.completed, todayIsoDate);
  const priorityInfo = PRIORITY_CONFIG[task.priority];
  const repeatLabel = formatRepeatLabel(task.repeat);
  const reminderInfo = formatReminderDisplay(task.reminderAt, task.completed, now);
  const isApproaching = reminderInfo?.status === 'approaching';
  const isReminderOverdue = reminderInfo?.status === 'overdue';

  const appearance = getTaskPaperAppearance(task, index, categories);
  const paperTheme = PAPER_STYLES[appearance.paperColor];
  const persona = buildTaskTeamPersona(task, latestChatMessage, now);

  const [checkinOpen, setCheckinOpen] = useState(false);
  const [checkinText, setCheckinText] = useState('');
  const [checkinSending, setCheckinSending] = useState(false);
  const [checkinSentNotice, setCheckinSentNotice] = useState(false);
  const [checkinError, setCheckinError] = useState<string | null>(null);
  const [pinTapped, setPinTapped] = useState(false);
  const pinTapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pinTapTimerRef.current !== null) {
        window.clearTimeout(pinTapTimerRef.current);
      }
    };
  }, []);

  const handleTapPin = () => {
    setPinTapped(false);
    window.requestAnimationFrame(() => {
      setPinTapped(true);
    });
    if (pinTapTimerRef.current !== null) {
      window.clearTimeout(pinTapTimerRef.current);
    }
    pinTapTimerRef.current = window.setTimeout(() => {
      setPinTapped(false);
      pinTapTimerRef.current = null;
    }, 520);
    onPinClick?.(task.id);
  };

  const handleOpenCheckin = () => {
    setCheckinError(null);
    setCheckinSentNotice(false);
    setCheckinText((prev) => (prev.trim() ? prev : persona.suggestedUpdate));
    setCheckinOpen((prev) => !prev);
  };

  const handleSubmitCheckin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (checkinSending) return;
    const trimmed = checkinText.trim();
    if (!trimmed) {
      setCheckinError('Write a brief update for the team.');
      return;
    }

    setCheckinSending(true);
    setCheckinError(null);
    try {
      const result = await onPostTaskTeamCheckin(task, trimmed);
      if (!result.ok) {
        setCheckinError(result.error ?? 'Unable to post team update.');
        return;
      }
      setCheckinOpen(false);
      setCheckinText('');
      setCheckinSentNotice(true);
    } finally {
      setCheckinSending(false);
    }
  };

  return (
    <li
      data-testid="task-row"
      data-task-id={task.id}
      data-category={task.category}
      data-priority={task.priority}
      data-paper-color={appearance.paperColor}
      data-pin-color={appearance.pinColor}
      data-newly-added={isNewlyAdded ? 'true' : 'false'}
      data-reminder-status={reminderInfo?.status ?? 'none'}
      data-selected={isSelected ? 'true' : 'false'}
      draggable={!bulkMode}
      onDragStart={(e) => {
        if (bulkMode) return;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', task.id);
        onDragStart(task.id);
      }}
      onDragOver={(e) => {
        if (bulkMode) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        onDragOver(task.id);
      }}
      onDrop={(e) => {
        if (bulkMode) return;
        e.preventDefault();
        onDrop(task.id);
      }}
      onDragEnd={onDragEnd}
      className={`group/paper relative flex flex-col justify-between gap-3 rounded-sm border px-4 pt-6 pb-4 transition-all duration-150 ${
        paperTheme.surface
      } ${appearance.tiltClass} hover:rotate-0 hover:-translate-y-0.5 shadow-[0_10px_22px_-8px_rgba(0,0,0,0.58)] hover:shadow-[0_16px_28px_-8px_rgba(0,0,0,0.68)] ${
        isNewlyAdded ? 'paper-settle-animate' : ''
      } ${
        isDragging ? 'opacity-50 scale-[0.98]' : ''
      } ${
        isSelected
          ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-[#182420]'
          : isDropTarget
            ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-[#182420]'
            : isApproaching
              ? 'ring-2 ring-amber-500/80'
              : ''
      } ${task.completed ? 'opacity-85' : ''}`}
    >
      <PinnedTwineGraphic
        pinColor={appearance.pinColor}
        isNewlyAdded={isNewlyAdded}
        isTapped={pinTapped}
        onClick={handleTapPin}
      />

      {/* Subtle folded paper corner */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 h-3.5 w-3.5 bg-gradient-to-tl from-black/15 via-black/5 to-transparent"
      />

      {/* Paper Top Row: Grip/Select + Completion Checkbox + Title & Notes */}
      <div className="flex items-start gap-2 min-w-0">
        {bulkMode ? (
          <label className="flex h-10 w-8 shrink-0 items-center justify-center rounded hover:bg-black/5 cursor-pointer">
            <input
              type="checkbox"
              data-testid="bulk-select-checkbox"
              checked={isSelected}
              onChange={() => onToggleSelect(task.id)}
              aria-label={`Select '${task.title}'`}
              className="h-4 w-4 rounded border-stone-500 bg-white text-blue-600 focus:ring-blue-600"
            />
          </label>
        ) : (
          <button
            type="button"
            data-testid="drag-handle"
            aria-label={`Reorder '${task.title}'. Use Up or Down arrow keys.`}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                onMoveByOffset(task.id, -1);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                onMoveByOffset(task.id, 1);
              }
            }}
            className="flex h-10 w-6 shrink-0 cursor-grab active:cursor-grabbing items-center justify-center rounded text-stone-500/80 hover:bg-black/5 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <GripVertical className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          role="checkbox"
          aria-checked={task.completed}
          aria-label={
            task.completed
              ? `Mark '${task.title}' as active`
              : `Mark '${task.title}' as complete`
          }
          onClick={() => onToggleComplete(task.id)}
          className="flex h-10 w-8 shrink-0 items-center justify-center rounded hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <span
            className={`flex h-4.5 w-4.5 items-center justify-center rounded border transition-colors ${
              task.completed
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-500 bg-white/85 text-transparent hover:border-stone-800'
            }`}
          >
            <Check className="h-3 w-3 stroke-[2.75]" aria-hidden="true" />
          </span>
        </button>

        <div className="min-w-0 flex-1 pt-1">
          <div
            className={`text-[15px] font-semibold leading-snug break-words ${
              task.completed ? 'line-through text-stone-600' : 'text-stone-900'
            }`}
          >
            {task.title}
          </div>

          {task.notes && (
            <p
              className={`mt-1 text-sm leading-relaxed break-words ${
                task.completed ? 'text-stone-600/80' : 'text-stone-700'
              }`}
            >
              {task.notes}
            </p>
          )}

          {/* Unboxed typographic metadata */}
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-700">
            <span
              className={`inline-flex items-center gap-1.5 ${
                task.completed ? 'text-stone-600' : priorityInfo.textClass
              }`}
            >
              <span
                data-testid="priority-indicator"
                aria-hidden="true"
                className={`h-2 w-2 rounded-full shrink-0 ${
                  task.completed ? 'bg-stone-400' : priorityInfo.dotClass
                }`}
              />
              <span>{priorityInfo.label}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium">{task.category}</span>
            {formattedDue && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-mono tabular-nums ${
                    overdue ? 'text-red-800 font-semibold' : ''
                  }`}
                >
                  {overdue ? `Overdue (${formattedDue})` : `Due ${formattedDue}`}
                </span>
              </>
            )}
            {reminderInfo && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  data-testid="reminder-indicator"
                  className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                    task.completed
                      ? 'text-stone-500'
                      : isApproaching
                        ? 'text-amber-900 font-semibold'
                        : isReminderOverdue
                          ? 'text-red-800 font-semibold'
                          : 'text-stone-700'
                  }`}
                >
                  {isApproaching || isReminderOverdue ? (
                    <BellRing className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Bell className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{reminderInfo.label}</span>
                </span>
              </>
            )}
            {repeatLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-blue-900">{repeatLabel}</span>
              </>
            )}
            {(task.collaboratorEmails?.length ?? 0) > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  data-testid="task-collaborators-meta"
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-stone-700"
                >
                  <Users className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{task.collaboratorEmails!.length} shared</span>
                </span>
              </>
            )}
            {isCollaboratorOnly && task.ownerEmail && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-blue-900">
                  Shared by {task.ownerEmail}
                </span>
              </>
            )}
            {task.completed && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-900">Completed</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Task-as-Team-Member Presence & Live Interaction Strip */}
      <div
        data-testid="task-team-member-strip"
        className={`flex flex-col gap-2 border-t pt-2.5 ${paperTheme.innerRule}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span
              aria-hidden="true"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded border font-mono text-[11px] font-bold ${paperTheme.avatar}`}
            >
              {persona.initials}
            </span>
            <p
              data-testid="task-assignee-meta"
              className="text-xs leading-snug text-stone-800 min-w-0 break-words"
            >
              {persona.voiceLine}
            </p>
          </div>

          {!isCollaboratorOnly && (
            <div className="shrink-0">
              <label htmlFor={`quick-assign-${task.id}`} className="sr-only">
                Assign teammate to {task.title}
              </label>
              <select
                id={`quick-assign-${task.id}`}
                data-testid="task-quick-assign"
                aria-label={`Assign teammate to '${task.title}'`}
                value={task.assigneeId ?? ''}
                onChange={(e) => onQuickAssign(task.id, e.target.value)}
                className="h-8 max-w-[165px] rounded border border-stone-900/15 bg-white/75 px-2 text-xs font-medium text-stone-900 hover:bg-white focus:border-blue-600 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {teamMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {checkinSentNotice && !checkinOpen && (
          <p
            data-testid="task-checkin-confirmation"
            className="text-[11px] font-medium text-emerald-900"
          >
            Update posted by this task to #All Team chat.
          </p>
        )}

        {checkinOpen && (
          <form
            data-testid={`checkin-form-${task.id}`}
            onSubmit={handleSubmitCheckin}
            className="flex flex-col gap-1.5"
          >
            <div className="flex items-center gap-1.5">
              <label htmlFor={`checkin-input-${task.id}`} className="sr-only">
                Post team update as {task.title}
              </label>
              <input
                id={`checkin-input-${task.id}`}
                data-testid={`checkin-input-${task.id}`}
                type="text"
                maxLength={500}
                value={checkinText}
                onChange={(e) => {
                  setCheckinText(e.target.value);
                  if (checkinError) setCheckinError(null);
                }}
                placeholder="Share a quick check-in with #All Team..."
                className="h-8 flex-1 min-w-0 rounded border border-stone-900/20 bg-white/90 px-2.5 text-xs text-stone-900 placeholder:text-stone-500 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                data-testid={`checkin-submit-${task.id}`}
                disabled={checkinSending}
                className="inline-flex h-8 items-center gap-1 rounded bg-stone-900 px-2.5 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Send className="h-3 w-3" aria-hidden="true" />
                <span>Post</span>
              </button>
              <button
                type="button"
                onClick={() => setCheckinOpen(false)}
                aria-label="Cancel team check-in"
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-stone-900/15 bg-white/60 text-stone-700 hover:bg-white shrink-0"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            {checkinError && (
              <p role="alert" className="text-[11px] font-medium text-red-800">
                {checkinError}
              </p>
            )}
          </form>
        )}
      </div>

      {/* Paper Footer Actions */}
      <div
        className={`flex items-center justify-between gap-2 border-t pt-2 ${paperTheme.innerRule}`}
      >
        <div className="flex flex-wrap items-center gap-1">
          {!task.completed && (
            <button
              type="button"
              data-testid={`focus-task-${task.id}`}
              onClick={() => onFocus(task.id)}
              aria-label={`Focus '${task.title}'`}
              title="Focus Mode"
              className="inline-flex h-8 items-center justify-center gap-1 rounded px-2 text-xs font-medium text-stone-800 hover:bg-black/8 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Focus</span>
            </button>
          )}

          <button
            type="button"
            data-testid={`chat-task-${task.id}`}
            onClick={() => onOpenChat(task.id)}
            aria-label={`Chat about '${task.title}'${chatCount > 0 ? ` (${chatCount} messages)` : ''}`}
            title="Task Chat"
            className="inline-flex h-8 items-center justify-center gap-1 rounded px-2 text-xs font-medium text-stone-800 hover:bg-black/8 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Chat</span>
            {chatCount > 0 && (
              <span className="font-mono text-[11px] font-semibold tabular-nums text-blue-800">
                {chatCount}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid={`checkin-task-${task.id}`}
            onClick={handleOpenCheckin}
            aria-expanded={checkinOpen}
            aria-label={`Post team update as '${task.title}'`}
            title="Post team update as this task"
            className={`inline-flex h-8 items-center justify-center gap-1 rounded px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
              checkinOpen
                ? 'bg-stone-900 text-white'
                : 'text-stone-800 hover:bg-black/8'
            }`}
          >
            <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Team Update</span>
          </button>
        </div>

        {!isCollaboratorOnly && (
          <div className="flex items-center gap-1 shrink-0">
            {task.completed && !task.archived && onArchive && (
              <button
                type="button"
                data-testid={`archive-task-${task.id}`}
                onClick={() => onArchive(task.id)}
                aria-label={`Move '${task.title}' to Archive`}
                title="Move to Archive"
                className="inline-flex h-8 items-center justify-center gap-1 rounded px-2 text-xs font-medium text-emerald-900 hover:bg-emerald-900/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Archive</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label={`Edit '${task.title}'`}
              className="inline-flex h-8 items-center justify-center gap-1 rounded px-2 text-xs font-medium text-stone-800 hover:bg-black/8 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={() => onDelete(task)}
              aria-label={`Delete '${task.title}'`}
              className="inline-flex h-8 items-center justify-center gap-1 rounded px-2 text-xs font-medium text-red-900 hover:bg-red-900/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
