import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Hash,
  MessageSquare,
  Pin,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  ChatChannelType,
  Task,
  TeamChatMessage,
} from '../types/task';
import {
  CHAT_MESSAGE_MAX_LENGTH,
  countMessagesByTask,
  filterChatMessages,
  validateChatMessageBody,
} from '../utils/taskLogic';

interface ChatPanelProps {
  tasks: readonly Task[];
  messages: readonly TeamChatMessage[];
  channelType: ChatChannelType;
  selectedTaskId: string | null;
  currentUserId: string;
  isAdmin?: boolean;
  disabled?: boolean;
  onSelectChannel: (channelType: ChatChannelType, taskId?: string | null) => void;
  onSendMessage: (
    channelType: ChatChannelType,
    task: Task | null,
    body: string,
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onDeleteMessage: (messageId: string) => void;
  onFocusTask: (taskId: string) => void;
  onBackToTasks: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'TM';
}

function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function ChatPanel({
  tasks,
  messages,
  channelType,
  selectedTaskId,
  currentUserId,
  isAdmin = false,
  disabled = false,
  onSelectChannel,
  onSendMessage,
  onDeleteMessage,
  onFocusTask,
  onBackToTasks,
}: ChatPanelProps) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  const selectedTask = useMemo(() => {
    if (channelType !== 'task') return null;
    return tasks.find((t) => t.id === selectedTaskId) ?? tasks[0] ?? null;
  }, [channelType, tasks, selectedTaskId]);

  const effectiveTaskId = channelType === 'task' ? (selectedTask?.id ?? null) : null;

  const taskMessageCounts = useMemo(
    () => countMessagesByTask(messages),
    [messages],
  );

  const allTeamCount = useMemo(
    () => messages.filter((m) => m.channelType === 'all').length,
    [messages],
  );

  const threadMessages = useMemo(
    () => filterChatMessages(messages, channelType, effectiveTaskId),
    [messages, channelType, effectiveTaskId],
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (disabled || sending) return;
    if (channelType === 'task' && !selectedTask) {
      setError('Select a task thread before sending a message.');
      return;
    }

    const validation = validateChatMessageBody(draft);
    if (!validation.valid) {
      setError(validation.error ?? 'Message cannot be empty.');
      return;
    }

    setSending(true);
    try {
      const result = await onSendMessage(
        channelType,
        channelType === 'task' ? selectedTask : null,
        validation.normalizedBody,
      );
      if (!result.ok) {
        setError(result.error ?? 'Unable to send message.');
        return;
      }
      setDraft('');
      setError(null);
      requestAnimationFrame(() => {
        feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div data-testid="chat-panel" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Team Chat
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Coordinate across the whole team or open a dedicated thread for any task.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToTasks}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Tasks</span>
        </button>
      </div>

      {/* Mobile-first channel & task thread selector */}
      <div className="lg:hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
        <div
          role="tablist"
          aria-label="Chat channel scope"
          className="grid grid-cols-2 rounded-lg bg-slate-100 dark:bg-slate-800 p-1 gap-1"
        >
          <button
            type="button"
            role="tab"
            data-testid="chat-tab-all-mobile"
            aria-selected={channelType === 'all'}
            onClick={() => onSelectChannel('all', null)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
              channelType === 'all'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Hash className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All Team ({allTeamCount})</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="chat-tab-task-mobile"
            aria-selected={channelType === 'task'}
            onClick={() => onSelectChannel('task', selectedTask?.id ?? tasks[0]?.id ?? null)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
              channelType === 'task'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Task Thread</span>
          </button>
        </div>

        {channelType === 'task' && (
          <div>
            <label
              htmlFor="mobile-chat-task-select"
              className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Select task conversation
            </label>
            <select
              id="mobile-chat-task-select"
              data-testid="mobile-chat-task-select"
              value={effectiveTaskId ?? ''}
              onChange={(e) => onSelectChannel('task', e.target.value || null)}
              className="h-10 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-medium text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
            >
              {tasks.length === 0 ? (
                <option value="">No tasks available</option>
              ) : (
                tasks.map((task) => {
                  const count = taskMessageCounts[task.id] ?? 0;
                  return (
                    <option key={task.id} value={task.id}>
                      {task.title} {count > 0 ? `(${count})` : ''}
                    </option>
                  );
                })
              )}
            </select>
          </div>
        )}
      </div>

      {/* Main Split Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden min-h-[480px]">
        {/* Desktop Channel Sidebar */}
        <aside
          aria-label="Chat channels"
          className="hidden lg:flex lg:col-span-4 xl:col-span-3 flex-col border-r border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60"
        >
          <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-1">
            <p className="px-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              Team Channel
            </p>
            <button
              type="button"
              data-testid="chat-channel-all"
              onClick={() => onSelectChannel('all', null)}
              className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                channelType === 'all'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Hash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">All Team</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {allTeamCount}
              </span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1 max-h-[440px]">
            <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              Task Threads ({tasks.length})
            </p>
            {tasks.length === 0 ? (
              <p className="px-2 py-3 text-xs text-slate-500 dark:text-slate-400">
                Create a task to start a task-specific thread.
              </p>
            ) : (
              tasks.map((task) => {
                const isSelected = channelType === 'task' && effectiveTaskId === task.id;
                const count = taskMessageCounts[task.id] ?? 0;
                return (
                  <button
                    key={task.id}
                    type="button"
                    data-testid={`chat-channel-task-${task.id}`}
                    onClick={() => onSelectChannel('task', task.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-medium'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
                      <span className={`truncate ${task.completed ? 'line-through opacity-70' : ''}`}>
                        {task.title}
                      </span>
                    </span>
                    {count > 0 && (
                      <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Active Conversation Pane */}
        <section
          aria-label="Active chat conversation"
          className="lg:col-span-8 xl:col-span-9 flex flex-col justify-between min-h-[420px]"
        >
          {/* Thread Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {channelType === 'all' ? (
                  <Users className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <h3
                  data-testid="active-chat-heading"
                  className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate"
                >
                  {channelType === 'all'
                    ? '# All Team'
                    : selectedTask
                      ? selectedTask.title
                      : 'Task Thread'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {channelType === 'all'
                    ? 'Workspace-wide announcements, standups, and team updates'
                    : selectedTask
                      ? `${selectedTask.category} · ${threadMessages.length} ${threadMessages.length === 1 ? 'message' : 'messages'}`
                      : 'Choose a task to collaborate'}
                </p>
              </div>
            </div>

            {channelType === 'task' && selectedTask && !selectedTask.completed && (
              <button
                type="button"
                onClick={() => onFocusTask(selectedTask.id)}
                className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                Focus Task
              </button>
            )}
          </div>

          {/* Messages List */}
          <div
            data-testid="chat-message-list"
            className="flex-1 overflow-y-auto px-4 py-4 space-y-4 max-h-[380px]"
          >
            {threadMessages.length === 0 ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center px-4">
                <MessageSquare
                  className="h-8 w-8 text-slate-300 dark:text-slate-600 mb-2"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {channelType === 'all'
                    ? 'No team messages yet'
                    : 'No messages on this task yet'}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                  {channelType === 'all'
                    ? 'Start a quick update for everyone in the workspace.'
                    : 'Share blockers, handoff notes, or review feedback right inside this task.'}
                </p>
              </div>
            ) : (
              threadMessages.map((msg) => {
                const isOwn =
                  msg.senderId === currentUserId ||
                  msg.senderId === 'local_user' ||
                  isAdmin;
                const isTaskMember = msg.senderName.startsWith('Task · ');
                return (
                  <div
                    key={msg.id}
                    data-testid="chat-message-item"
                    className="group flex items-start gap-3"
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-semibold ${
                        isTaskMember
                          ? 'border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isTaskMember ? (
                        <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        getInitials(msg.senderName)
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {msg.senderName}
                          </span>
                          {isTaskMember && (
                            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                              Task Note
                            </span>
                          )}
                          <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                            {formatMessageTime(msg.createdAt)}
                          </span>
                        </div>

                        {!disabled && isOwn && (
                          <button
                            type="button"
                            onClick={() => onDeleteMessage(msg.id)}
                            aria-label={`Delete message from ${msg.senderName}`}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 dark:text-slate-500 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 transition-opacity"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200 break-words whitespace-pre-wrap">
                        {msg.body}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={feedEndRef} />
          </div>

          {/* Message Composer */}
          <form
            data-testid="chat-composer-form"
            onSubmit={handleSubmit}
            noValidate
            className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/80 p-3 sm:p-4 space-y-2"
          >
            <div className="flex items-end gap-2">
              <div className="flex-1 min-w-0">
                <label htmlFor="chat-message-input" className="sr-only">
                  Write a team message
                </label>
                <input
                  id="chat-message-input"
                  data-testid="chat-message-input"
                  type="text"
                  maxLength={CHAT_MESSAGE_MAX_LENGTH}
                  disabled={disabled || (channelType === 'task' && !selectedTask)}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={
                    channelType === 'all'
                      ? 'Message #all-team...'
                      : selectedTask
                        ? `Message about "${selectedTask.title}"...`
                        : 'Select a task first...'
                  }
                  className="h-10 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none disabled:opacity-50"
                />
              </div>

              <button
                type="submit"
                data-testid="chat-send-btn"
                disabled={disabled || sending || (channelType === 'task' && !selectedTask)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-4 text-xs sm:text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Send</span>
              </button>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            )}
          </form>
        </section>
      </div>
    </div>
  );
}
