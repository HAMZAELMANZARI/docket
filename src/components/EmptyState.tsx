import { ClipboardList, FilterX, Plus } from 'lucide-react';

interface EmptyStateProps {
  hasAnyTasks: boolean;
  onAddFirstTask: () => void;
  onClearFilters: () => void;
}

export function EmptyState({
  hasAnyTasks,
  onAddFirstTask,
  onClearFilters,
}: EmptyStateProps) {
  return (
    <div className="flex items-center justify-center px-4 py-12 sm:py-16">
      <div className="relative flex w-full max-w-md flex-col items-center rounded-sm border border-[#e6d687] bg-[#fef6cf] px-6 py-10 text-center shadow-[0_12px_24px_-8px_rgba(0,0,0,0.55)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -top-2.5 h-5 w-5 -translate-x-1/2 rounded-full border-2 border-red-800 bg-red-600 shadow-md"
        />
        <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-stone-900/15 bg-white/70 text-stone-700">
          {hasAnyTasks ? (
            <FilterX className="h-6 w-6" aria-hidden="true" />
          ) : (
            <ClipboardList className="h-6 w-6" aria-hidden="true" />
          )}
        </div>

        <h2 className="mt-4 font-display text-base font-semibold text-stone-900">
          {hasAnyTasks ? 'No tasks match your filters' : 'Your blackboard is empty'}
        </h2>

        <p className="mt-1.5 max-w-sm text-sm text-stone-700">
          {hasAnyTasks
            ? 'Try adjusting your search query, status tab, or category selection.'
            : 'Pin your first task above to organize priorities, collaborate with teammates, and track progress.'}
        </p>

        <div className="mt-6">
          {hasAnyTasks ? (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-2 rounded-md border border-stone-900/20 bg-white/85 px-4 py-2 text-sm font-medium text-stone-900 hover:bg-white transition-colors whitespace-nowrap"
            >
              Reset Filters
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddFirstTask}
              className="inline-flex items-center gap-2 rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add First Task</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
