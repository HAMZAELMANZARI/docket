import { useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  CalendarCheck2,
  RotateCcw,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { Task, TaskCategory } from '../types/task';
import {
  filterArchivedTasks,
  formatDueDate,
  getCategoryPaperColor,
  type TaskPaperColorKey,
} from '../utils/taskLogic';

interface ArchivePanelProps {
  archivedTasks: readonly Task[];
  categories: readonly string[];
  boardCompletedCount: number;
  disabled?: boolean;
  onRestoreTask: (taskId: string) => void;
  onDeleteTask: (task: Task) => void;
  onArchiveBoardCompleted: () => void;
  onClearArchive: () => void;
  onBackToTasks: () => void;
}

const CATEGORY_SWATCH: Record<TaskPaperColorKey, string> = {
  canary: 'bg-[#f5e393] border-[#d8c15e]',
  sky: 'bg-[#bfdfff] border-[#8fc0f0]',
  sage: 'bg-[#bfe9ce] border-[#89cf9f]',
  rose: 'bg-[#ffd0d9] border-[#eb9fae]',
  lavender: 'bg-[#d9ccff] border-[#b7a1f5]',
  peach: 'bg-[#ffd6b3] border-[#eab07c]',
};

function formatArchiveTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Recently';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Recently';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ArchivePanel({
  archivedTasks,
  categories,
  boardCompletedCount,
  disabled = false,
  onRestoreTask,
  onDeleteTask,
  onArchiveBoardCompleted,
  onClearArchive,
  onBackToTasks,
}: ArchivePanelProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<TaskCategory | 'All'>('All');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredTasks = useMemo(
    () => filterArchivedTasks(archivedTasks, selectedCategory, query),
    [archivedTasks, selectedCategory, query],
  );

  const availableCategories = useMemo(() => {
    const seen = new Set(categories);
    for (const task of archivedTasks) {
      if (task.category) seen.add(task.category);
    }
    return Array.from(seen);
  }, [categories, archivedTasks]);

  return (
    <section aria-label="Archived tasks" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
            <Archive className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Archive
              </h2>
              <span
                data-testid="archive-total-count"
                className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300"
              >
                {archivedTasks.length} stored
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Long-term storage for completed tasks moved off the blackboard.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {boardCompletedCount > 0 && (
            <button
              type="button"
              data-testid="archive-all-board-completed"
              disabled={disabled}
              onClick={onArchiveBoardCompleted}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 px-3 text-xs font-medium text-blue-700 dark:text-blue-300 hover:bg-blue-100/80 dark:hover:bg-blue-950/70 disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Archive {boardCompletedCount} completed on board</span>
            </button>
          )}

          {archivedTasks.length > 0 && !confirmClear && (
            <button
              type="button"
              data-testid="clear-archive-btn"
              disabled={disabled}
              onClick={() => setConfirmClear(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-red-200 dark:hover:border-red-900 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Empty Archive</span>
            </button>
          )}

          {archivedTasks.length > 0 && confirmClear && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/40 px-2 py-1">
              <button
                type="button"
                data-testid="confirm-clear-archive-btn"
                disabled={disabled}
                onClick={() => {
                  onClearArchive();
                  setConfirmClear(false);
                }}
                className="h-7 rounded bg-red-600 px-2.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-45 whitespace-nowrap"
              >
                Delete all {archivedTasks.length}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-7 rounded px-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onBackToTasks}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Board</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              />
              <label htmlFor="archive-search" className="sr-only">
                Search archived tasks
              </label>
              <input
                id="archive-search"
                data-testid="archive-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search archive..."
                className="h-9 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pl-9 pr-8 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear archive search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <label htmlFor="archive-category-filter" className="sr-only">
              Filter archive by category
            </label>
            <select
              id="archive-category-filter"
              data-testid="archive-category-filter"
              aria-label="Filter archive by category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
            >
              <option value="All">All categories</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {filteredTasks.length} of {archivedTasks.length}
          </span>
        </div>

        {filteredTasks.length > 0 ? (
          <ul
            data-testid="archive-list"
            className="divide-y divide-slate-200 dark:divide-slate-800"
          >
            {filteredTasks.map((task) => {
              const colorKey = getCategoryPaperColor(task.category, categories);
              const swatchClass = CATEGORY_SWATCH[colorKey];
              const archivedLabel = formatArchiveTimestamp(
                task.archivedAt ?? task.updatedAt,
              );
              const completedLabel = formatArchiveTimestamp(
                task.completedAt ?? task.updatedAt,
              );
              const dueLabel = formatDueDate(task.dueDate);

              return (
                <li
                  key={task.id}
                  data-testid="archive-item"
                  data-task-id={task.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <span
                      aria-hidden="true"
                      className={`mt-1 h-3.5 w-3.5 shrink-0 rounded-xs border ${swatchClass}`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words">
                        {task.title}
                      </p>
                      {task.notes && (
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2 break-words">
                          {task.notes}
                        </p>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {task.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{task.priority} priority</span>
                        {dueLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Due {dueLabel}</span>
                          </>
                        )}
                        {task.assigneeName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <User className="h-3 w-3" aria-hidden="true" />
                              <span>{task.assigneeName}</span>
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <CalendarCheck2 className="h-3 w-3" aria-hidden="true" />
                          <span>Completed {completedLabel}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[11px]">
                          Archived {archivedLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                    <button
                      type="button"
                      data-testid={`restore-task-${task.id}`}
                      disabled={disabled}
                      onClick={() => onRestoreTask(task.id)}
                      aria-label={`Restore '${task.title}' to board`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-700 dark:hover:text-blue-300 hover:border-blue-200 dark:hover:border-blue-800 disabled:opacity-45 transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Restore</span>
                    </button>
                    <button
                      type="button"
                      data-testid={`delete-archived-${task.id}`}
                      disabled={disabled}
                      onClick={() => onDeleteTask(task)}
                      aria-label={`Permanently delete '${task.title}'`}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-red-200 dark:hover:border-red-900 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-45 transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div
            data-testid="archive-empty-state"
            className="flex flex-col items-center justify-center px-6 py-14 text-center"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500">
              <Archive className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {archivedTasks.length === 0
                ? 'Your archive is empty'
                : 'No archived tasks match this filter'}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              {archivedTasks.length === 0
                ? 'Move completed tasks from the blackboard into Archive to keep your active board focused while preserving finished work.'
                : 'Try clearing your search query or switching to All categories.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {archivedTasks.length === 0 && boardCompletedCount > 0 && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={onArchiveBoardCompleted}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-45 transition-colors"
                >
                  <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Archive {boardCompletedCount} completed</span>
                </button>
              )}
              {archivedTasks.length > 0 && (query || selectedCategory !== 'All') ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSelectedCategory('All');
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors"
                >
                  Reset filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onBackToTasks}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors"
                >
                  Return to blackboard
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
