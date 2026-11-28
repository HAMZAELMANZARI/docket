import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  Archive,
  CheckCircle2,
  CheckSquare,
  Clock,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  TaskFilterState,
  TaskSortOption,
  TaskStatusFilter,
  TeamMember,
} from '../types/task';

interface TaskToolbarProps {
  searchInputRef: RefObject<HTMLInputElement | null>;
  filters: TaskFilterState;
  teamMembers: readonly TeamMember[];
  completedCount: number;
  visibleCount: number;
  totalCount: number;
  bulkMode: boolean;
  selectedCount: number;
  selectedCompletedCount: number;
  allVisibleSelected: boolean;
  recentSearches: readonly string[];
  onCommitSearch: (query: string) => void;
  onRemoveRecentSearch: (query: string) => void;
  onClearRecentSearches: () => void;
  onToggleBulkMode: () => void;
  onToggleSelectAllVisible: () => void;
  onBatchComplete: () => void;
  onBatchArchive: () => void;
  onBatchDelete: () => void;
  onStatusChange: (status: TaskStatusFilter) => void;
  onAssigneeChange: (assigneeId: string) => void;
  onQueryChange: (query: string) => void;
  onSortChange: (sortBy: TaskSortOption) => void;
  onArchiveCompleted: () => void;
  onClearCompleted: () => void;
}

const STATUS_TABS: { value: TaskStatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
];

export function TaskToolbar({
  searchInputRef,
  filters,
  teamMembers,
  completedCount,
  visibleCount,
  totalCount,
  bulkMode,
  selectedCount,
  selectedCompletedCount,
  allVisibleSelected,
  recentSearches,
  onCommitSearch,
  onRemoveRecentSearch,
  onClearRecentSearches,
  onToggleBulkMode,
  onToggleSelectAllVisible,
  onBatchComplete,
  onBatchArchive,
  onBatchDelete,
  onStatusChange,
  onAssigneeChange,
  onQueryChange,
  onSortChange,
  onArchiveCompleted,
  onClearCompleted,
}: TaskToolbarProps) {
  const [recentOpen, setRecentOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const trimmed = filters.query.trim();
    if (!trimmed) return;
    const timerId = window.setTimeout(() => {
      onCommitSearch(trimmed);
    }, 650);
    return () => window.clearTimeout(timerId);
  }, [filters.query, onCommitSearch]);

  useEffect(() => {
    if (!recentOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setRecentOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRecentOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [recentOpen]);

  const handleApplyRecent = (query: string) => {
    onQueryChange(query);
    onCommitSearch(query);
    setRecentOpen(false);
    searchInputRef.current?.focus();
  };

  return (
    <div className="border-b border-slate-200 dark:border-slate-800">
      <div className="flex flex-col gap-2.5 px-3 sm:px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 flex-wrap">
            <div
              role="tablist"
              aria-label="Filter tasks by status"
              className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-800 p-1"
            >
              {STATUS_TABS.map((tab) => {
                const active = filters.status === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onStatusChange(tab.value)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
              {visibleCount} of {totalCount}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="toggle-bulk-mode"
              aria-pressed={bulkMode}
              disabled={visibleCount === 0 && !bulkMode}
              onClick={onToggleBulkMode}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 ${
                bulkMode
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 dark:border-blue-500'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70'
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{bulkMode ? 'Done' : 'Select'}</span>
            </button>

            {completedCount > 0 && !bulkMode && (
              <>
                <button
                  type="button"
                  data-testid="archive-completed-btn"
                  onClick={onArchiveCompleted}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-700 dark:hover:text-blue-300 hover:border-blue-200 dark:hover:border-blue-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Archive completed</span>
                </button>
                <button
                  type="button"
                  onClick={onClearCompleted}
                  className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-900 transition-colors whitespace-nowrap shrink-0"
                >
                  Clear completed
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div ref={searchContainerRef} className="relative w-full sm:w-64">
            <button
              type="button"
              data-testid="recent-searches-trigger"
              onClick={() => setRecentOpen((prev) => !prev)}
              aria-label="Recent searches"
              aria-expanded={recentOpen}
              aria-haspopup="true"
              title="Recent searches"
              className={`absolute left-1.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                recentOpen
                  ? 'bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400'
                  : 'text-slate-400 dark:text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <label htmlFor="task-search" className="sr-only">
              Search tasks
            </label>
            <input
              ref={searchInputRef}
              id="task-search"
              type="search"
              value={filters.query}
              onChange={(e) => onQueryChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && filters.query.trim()) {
                  onCommitSearch(filters.query);
                  setRecentOpen(false);
                }
              }}
              onBlur={() => {
                if (filters.query.trim()) {
                  onCommitSearch(filters.query);
                }
              }}
              placeholder="Search tasks..."
              className="h-9 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pl-9 pr-8 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
            />
            {filters.query ? (
              <button
                type="button"
                data-testid="clear-search-input"
                onClick={() => onQueryChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none hidden sm:inline-flex absolute right-2 top-1/2 -translate-y-1/2 items-center justify-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-400 dark:text-slate-500"
              >
                /
              </kbd>
            )}

            {recentOpen && (
              <div
                data-testid="recent-searches-dropdown"
                role="region"
                aria-label="Recent Searches"
                className="absolute left-0 right-0 sm:right-auto sm:w-72 top-full z-30 mt-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-3 py-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Recent Searches
                  </span>
                  {recentSearches.length > 0 && (
                    <button
                      type="button"
                      data-testid="clear-recent-searches"
                      onClick={onClearRecentSearches}
                      className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {recentSearches.length > 0 ? (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
                    {recentSearches.map((query) => (
                      <li
                        key={query}
                        className="flex items-center justify-between gap-2 px-2 py-1 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                      >
                        <button
                          type="button"
                          data-testid={`recent-search-item-${query}`}
                          onClick={() => handleApplyRecent(query)}
                          className="flex flex-1 items-center gap-2 min-w-0 rounded px-1.5 py-1.5 text-left text-xs text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white"
                        >
                          <Clock
                            className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500"
                            aria-hidden="true"
                          />
                          <span className="truncate">{query}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove "${query}" from recent searches`}
                          onClick={() => onRemoveRecentSearch(query)}
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 dark:text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400">
                    No recent searches yet. Search tasks to save quick filters.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <label htmlFor="task-assignee-filter" className="sr-only">
              Filter by assignee
            </label>
            <select
              id="task-assignee-filter"
              data-testid="assignee-filter"
              aria-label="Filter by assignee"
              value={filters.assigneeId ?? 'All'}
              onChange={(e) => onAssigneeChange(e.target.value)}
              className="h-9 flex-1 min-w-[120px] sm:flex-none sm:max-w-[150px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
            >
              <option value="All">All assignees</option>
              <option value="unassigned">Unassigned</option>
              {teamMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>

            <label htmlFor="task-sort" className="sr-only">
              Sort tasks
            </label>
            <select
              id="task-sort"
              aria-label="Sort tasks"
              value={filters.sortBy}
              onChange={(e) => onSortChange(e.target.value as TaskSortOption)}
              className="h-9 flex-1 min-w-[130px] sm:flex-none sm:max-w-[164px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
            >
              <option value="manual">Manual order</option>
              <option value="createdDesc">Newest first</option>
              <option value="priorityDesc">Priority: High to Low</option>
              <option value="dueDateAsc">Due date: Soonest</option>
              <option value="titleAsc">Title: A to Z</option>
            </select>
          </div>
        </div>
      </div>

      {bulkMode && (
        <div
          data-testid="bulk-action-bar"
          className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 px-4 py-2.5"
        >
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                data-testid="bulk-select-all"
                checked={allVisibleSelected}
                disabled={visibleCount === 0}
                onChange={onToggleSelectAllVisible}
                className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-blue-600 focus:ring-blue-600"
              />
              <span>{allVisibleSelected ? 'Deselect all' : 'Select all'}</span>
            </label>
            <span
              data-testid="bulk-selected-count"
              className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400"
            >
              {selectedCount} selected
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="bulk-complete-btn"
              disabled={selectedCount === 0}
              onClick={onBatchComplete}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mark complete</span>
            </button>

            <button
              type="button"
              data-testid="bulk-archive-btn"
              disabled={selectedCompletedCount === 0}
              onClick={onBatchArchive}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-700 dark:hover:text-blue-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Archive completed</span>
            </button>

            <button
              type="button"
              data-testid="bulk-delete-btn"
              disabled={selectedCount === 0}
              onClick={onBatchDelete}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-red-200 dark:border-red-900/70 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete selected</span>
            </button>

            <button
              type="button"
              onClick={onToggleBulkMode}
              className="h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
