import { CheckCircle2, Flame, Layers, TrendingUp } from 'lucide-react';
import type { TaskFilterState, TaskStats, TaskStatusFilter } from '../types/task';

interface SummaryStripProps {
  stats: TaskStats;
  categoryStats: TaskStats;
  filters: TaskFilterState;
  onSelectStatusView: (
    status: TaskStatusFilter,
    priority?: TaskFilterState['priority'],
  ) => void;
}

function getCompletionMotivation(rate: number, completed: number, total: number): string {
  if (total === 0) return 'Add a task to start tracking';
  if (rate === 100) return `All caught up · ${completed} of ${total} done`;
  if (rate >= 75) return `Nearly there · ${completed} of ${total} done`;
  if (rate >= 40) return `Solid pace · ${completed} of ${total} done`;
  if (completed > 0) return `Momentum started · ${completed} of ${total} done`;
  return `Ready to begin · 0 of ${total} done`;
}

export function SummaryStrip({
  stats,
  categoryStats,
  filters,
  onSelectStatusView,
}: SummaryStripProps) {
  const activeScope = filters.category === 'All' ? stats : categoryStats;
  const activeCategoryLabel =
    filters.category === 'All' ? 'All Categories' : filters.category;

  const isActiveFilter = filters.status === 'active' && filters.priority === 'All';
  const isHighFilter = filters.status === 'active' && filters.priority === 'high';
  const isCompletedFilter = filters.status === 'completed' && filters.priority === 'All';
  const isAllFilter = filters.status === 'all' && filters.priority === 'All';

  const openCopy =
    activeScope.active === 0
      ? 'Inbox zero — great work'
      : activeScope.active === 1
        ? '1 task left to wrap up'
        : `${activeScope.active} active items in queue`;

  const highCopy =
    activeScope.highPriorityActive === 0
      ? 'No urgent items pending'
      : activeScope.highPriorityActive === 1
        ? '1 focus task to tackle first'
        : `${activeScope.highPriorityActive} priority items need focus`;

  const completedCopy =
    activeScope.completed === 0
      ? 'Check off your first win'
      : activeScope.completed === 1
        ? '1 win logged so far'
        : `${activeScope.completed} tasks wrapped up`;

  const rateCopy = getCompletionMotivation(
    activeScope.completionRate,
    activeScope.completed,
    activeScope.total,
  );

  const isCategoryDone =
    activeScope.completionRate === 100 && activeScope.total > 0;

  return (
    <section
      aria-label="Task summary"
      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <button
          type="button"
          data-testid="summary-card-active"
          aria-pressed={isActiveFilter}
          onClick={() =>
            onSelectStatusView(isActiveFilter ? 'all' : 'active', 'All')
          }
          className={`group flex flex-col justify-between px-3 py-3 sm:px-4 sm:py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600 ${
            isActiveFilter
              ? 'bg-blue-50/70 dark:bg-blue-950/35'
              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
          }`}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Open Tasks
            </span>
            <Layers
              className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                isActiveFilter
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'
              }`}
              aria-hidden="true"
            />
          </div>
          <p
            data-testid="stat-active"
            className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100"
          >
            {activeScope.active}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate w-full">
            {openCopy}
          </p>
        </button>

        <button
          type="button"
          data-testid="summary-card-high"
          aria-pressed={isHighFilter}
          onClick={() =>
            onSelectStatusView(
              isHighFilter ? 'all' : 'active',
              isHighFilter ? 'All' : 'high',
            )
          }
          className={`group flex flex-col justify-between px-3 py-3 sm:px-4 sm:py-3.5 text-left border-l border-slate-200 dark:border-slate-800 lg:border-l-0 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600 ${
            isHighFilter
              ? 'bg-red-50/60 dark:bg-red-950/30'
              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
          }`}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              High Priority
            </span>
            <Flame
              className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                activeScope.highPriorityActive > 0
                  ? 'text-red-500 dark:text-red-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
              aria-hidden="true"
            />
          </div>
          <p
            data-testid="stat-high-priority"
            className={`mt-1.5 font-mono text-xl sm:text-2xl font-semibold tabular-nums ${
              activeScope.highPriorityActive > 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {activeScope.highPriorityActive}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate w-full">
            {highCopy}
          </p>
        </button>

        <button
          type="button"
          data-testid="summary-card-completed"
          aria-pressed={isCompletedFilter}
          onClick={() =>
            onSelectStatusView(isCompletedFilter ? 'all' : 'completed', 'All')
          }
          className={`group flex flex-col justify-between px-3 py-3 sm:px-4 sm:py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600 ${
            isCompletedFilter
              ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
          }`}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Completed
            </span>
            <CheckCircle2
              className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                activeScope.completed > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
              aria-hidden="true"
            />
          </div>
          <p
            data-testid="stat-completed"
            className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400"
          >
            {activeScope.completed}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate w-full">
            {completedCopy}
          </p>
        </button>

        <button
          type="button"
          data-testid="summary-card-rate"
          aria-pressed={isAllFilter}
          onClick={() => onSelectStatusView('all', 'All')}
          className={`group flex flex-col justify-between px-3 py-3 sm:px-4 sm:py-3.5 text-left border-l border-slate-200 dark:border-slate-800 lg:border-l-0 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600 ${
            isAllFilter
              ? 'bg-slate-50/80 dark:bg-slate-800/35'
              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
          }`}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
              {filters.category === 'All' ? 'Completion Rate' : `${filters.category} Rate`}
            </span>
            <TrendingUp
              className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                isCategoryDone
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-blue-600 dark:text-blue-400'
              }`}
              aria-hidden="true"
            />
          </div>
          <p
            data-testid="stat-rate"
            className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100"
          >
            {activeScope.completionRate}%
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate w-full">
            {rateCopy}
          </p>
        </button>
      </div>

      <div
        data-testid="summary-category-progress"
        className="flex flex-col gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 px-3 py-2.5 sm:px-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
              {activeCategoryLabel} Progress
            </span>
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
              ·
            </span>
            <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
              {activeScope.completed} of {activeScope.total}{' '}
              {activeScope.total === 1 ? 'task' : 'tasks'} done
            </span>
          </div>
          <span
            data-testid="category-progress-percent"
            className={`font-mono text-xs font-semibold tabular-nums ${
              isCategoryDone
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-blue-700 dark:text-blue-400'
            }`}
          >
            {activeScope.completionRate}%
          </span>
        </div>

        <div
          data-testid="category-progress-bar"
          role="progressbar"
          aria-label={`${activeCategoryLabel} completion progress: ${activeScope.completionRate}%`}
          aria-valuenow={activeScope.completionRate}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isCategoryDone
                ? 'bg-emerald-600 dark:bg-emerald-500'
                : 'bg-blue-600 dark:bg-blue-500'
            }`}
            style={{ width: `${activeScope.completionRate}%` }}
          />
        </div>
      </div>
    </section>
  );
}

