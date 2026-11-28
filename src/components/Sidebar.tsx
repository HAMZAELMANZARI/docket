import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Folder,
  Keyboard,
  Layers,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Shield,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import type { WorkspaceSection } from '../types/admin';
import type { Task, TaskCategory, TaskFilterState } from '../types/task';
import type { SidebarCollapsedSections, SidebarSectionKey } from '../utils/storage';
import { computeCategoryProgress } from '../utils/taskLogic';

interface SidebarProps {
  tasks: readonly Task[];
  categories: readonly string[];
  filters: TaskFilterState;
  activeSection: WorkspaceSection;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  collapsedSections: SidebarCollapsedSections;
  onToggleSectionCollapsed: (section: SidebarSectionKey) => void;
  onSelectSection: (section: WorkspaceSection) => void;
  onSelectStatusView: (
    status: TaskFilterState['status'],
    priority?: TaskFilterState['priority'],
  ) => void;
  onSelectCategory: (category: TaskCategory | 'All') => void;
  onAddCategory: (name: string) => { ok: boolean; error?: string };
  onRemoveCategory: (name: string) => void;
  onOpenShortcuts: () => void;
  isSignedIn: boolean;
  isAdmin: boolean;
  onOpenLanding: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  teamCount: number;
  chatCount: number;
  archivedCount: number;
}

export function Sidebar({
  tasks,
  categories,
  filters,
  activeSection,
  collapsed,
  onToggleCollapsed,
  collapsedSections,
  onToggleSectionCollapsed,
  onSelectSection,
  onSelectStatusView,
  onSelectCategory,
  onAddCategory,
  onRemoveCategory,
  onOpenShortcuts,
  isSignedIn,
  isAdmin,
  onOpenLanding,
  mobileOpen,
  onCloseMobile,
  teamCount,
  chatCount,
  archivedCount,
}: SidebarProps) {
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const handleCreateCategory = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = onAddCategory(newCategoryName);
    if (!result.ok) {
      setCategoryError(result.error ?? 'Invalid category name.');
      return;
    }
    setNewCategoryName('');
    setCategoryError(null);
    setAddingCategory(false);
  };

  const totalCount = tasks.length;
  const activeCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.filter((t) => t.completed).length;
  const highPriorityCount = tasks.filter((t) => !t.completed && t.priority === 'high').length;
  const overallPercentage =
    totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
  const categoryProgress = computeCategoryProgress(tasks, categories);

  const isTasksSection = activeSection === 'tasks';
  const isAllView = isTasksSection && filters.status === 'all' && filters.priority === 'All';
  const isActiveView = isTasksSection && filters.status === 'active' && filters.priority === 'All';
  const isHighPriorityView =
    isTasksSection && filters.status === 'active' && filters.priority === 'high';
  const isCompletedView =
    isTasksSection && filters.status === 'completed' && filters.priority === 'All';

  const canSeeAdminNav = !isSignedIn || isAdmin;

  const renderNavContent = (isCompact: boolean) => (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 overflow-y-auto overflow-x-hidden">
      <div>
        <div
          className={`flex h-16 items-center border-b border-slate-200 dark:border-slate-800 shrink-0 ${
            isCompact ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {!isCompact && (
            <button
              type="button"
              onClick={() => {
                onOpenLanding();
                onCloseMobile();
              }}
              title="View Docket overview"
              className="flex items-center gap-2.5 rounded-md py-1 pr-2 text-left hover:opacity-85 focus-visible:outline-2 focus-visible:outline-blue-600 min-w-0"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white">
                <CheckSquare className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
                Docket
              </span>
            </button>
          )}

          <button
            type="button"
            data-testid={isCompact ? 'sidebar-collapse-toggle' : 'sidebar-collapse-toggle'}
            onClick={onToggleCollapsed}
            aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!isCompact}
            title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            {isCompact ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {!isCompact && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="lg:hidden rounded-md p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className={`space-y-4 py-3.5 ${isCompact ? 'px-2' : 'px-3.5'}`}>
          <nav aria-label="Task views" className="space-y-1">
            {!isCompact && (
              <button
                type="button"
                data-testid="sidebar-section-toggle-views"
                aria-expanded={!collapsedSections.views}
                onClick={() => onToggleSectionCollapsed('views')}
                className="flex w-full items-center justify-between rounded px-2 py-1 text-xs font-medium text-slate-400 dark:text-slate-500 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              >
                <span>Views</span>
                {collapsedSections.views ? (
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}

            {(isCompact || !collapsedSections.views) && (
              <>
                <button
                  type="button"
                  aria-label={`All Tasks (${totalCount})`}
                  title={`All Tasks (${totalCount})`}
                  onClick={() => {
                    onSelectSection('tasks');
                    onSelectStatusView('all', 'All');
                    onCloseMobile();
                  }}
                  className={`flex items-center rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isCompact ? 'mx-auto h-10 w-10 justify-center' : 'w-full justify-between px-2.5 py-1.5'
                  } ${
                    isAllView
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!isCompact && <span>All Tasks</span>}
                  </span>
                  {!isCompact && (
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {totalCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  aria-label={`Active (${activeCount})`}
                  title={`Active (${activeCount})`}
                  onClick={() => {
                    onSelectSection('tasks');
                    onSelectStatusView('active', 'All');
                    onCloseMobile();
                  }}
                  className={`flex items-center rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isCompact ? 'mx-auto h-10 w-10 justify-center' : 'w-full justify-between px-2.5 py-1.5'
                  } ${
                    isActiveView
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <CheckSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!isCompact && <span>Active</span>}
                  </span>
                  {!isCompact && (
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {activeCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  aria-label={`High Priority (${highPriorityCount})`}
                  title={`High Priority (${highPriorityCount})`}
                  onClick={() => {
                    onSelectSection('tasks');
                    onSelectStatusView('active', 'high');
                    onCloseMobile();
                  }}
                  className={`flex items-center rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isCompact ? 'mx-auto h-10 w-10 justify-center' : 'w-full justify-between px-2.5 py-1.5'
                  } ${
                    isHighPriorityView
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!isCompact && <span>High Priority</span>}
                  </span>
                  {!isCompact && (
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {highPriorityCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  aria-label={`Completed (${completedCount})`}
                  title={`Completed (${completedCount})`}
                  onClick={() => {
                    onSelectSection('tasks');
                    onSelectStatusView('completed', 'All');
                    onCloseMobile();
                  }}
                  className={`flex items-center rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isCompact ? 'mx-auto h-10 w-10 justify-center' : 'w-full justify-between px-2.5 py-1.5'
                  } ${
                    isCompletedView
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!isCompact && <span>Completed</span>}
                  </span>
                  {!isCompact && (
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {completedCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="nav-archive"
                  aria-label={`Archive (${archivedCount})`}
                  title={`Archive (${archivedCount})`}
                  onClick={() => {
                    onSelectSection('archive');
                    onCloseMobile();
                  }}
                  className={`flex items-center rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isCompact ? 'mx-auto h-10 w-10 justify-center' : 'w-full justify-between px-2.5 py-1.5'
                  } ${
                    activeSection === 'archive'
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Archive className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!isCompact && <span>Archive</span>}
                  </span>
                  {!isCompact && (
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {archivedCount}
                    </span>
                  )}
                </button>
              </>
            )}
          </nav>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-3.5 space-y-1">
            {!isCompact && (
              <button
                type="button"
                data-testid="sidebar-section-toggle-insights"
                aria-expanded={!collapsedSections.insights}
                onClick={() => onToggleSectionCollapsed('insights')}
                className="flex w-full items-center justify-between rounded px-2 py-1 text-xs font-medium text-slate-400 dark:text-slate-500 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              >
                <span>Insights &amp; Team</span>
                {collapsedSections.insights ? (
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}

            {(isCompact || !collapsedSections.insights) && (
              <>
                <button
                  type="button"
                  data-testid="nav-analytics"
                  aria-label="Analytics"
                  title="Analytics (30-Day Trends)"
                  onClick={() => {
                    onSelectSection('analytics');
                    onCloseMobile();
                  }}
                  className={`flex items-center rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isCompact ? 'mx-auto h-10 w-10 justify-center' : 'w-full justify-between px-2.5 py-1.5'
                  } ${
                    activeSection === 'analytics'
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!isCompact && <span>Analytics</span>}
                  </span>
                  {!isCompact && (
                    <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                      30d
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="nav-team"
                  aria-label={`Team (${teamCount})`}
                  title={`Team & Responsibilities (${teamCount})`}
                  onClick={() => {
                    onSelectSection('team');
                    onCloseMobile();
                  }}
                  className={`flex items-center rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isCompact ? 'mx-auto h-10 w-10 justify-center' : 'w-full justify-between px-2.5 py-1.5'
                  } ${
                    activeSection === 'team'
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!isCompact && <span>Team</span>}
                  </span>
                  {!isCompact && (
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {teamCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="nav-chat"
                  aria-label={`Team Chat (${chatCount})`}
                  title={`Team Chat (${chatCount})`}
                  onClick={() => {
                    onSelectSection('chat');
                    onCloseMobile();
                  }}
                  className={`flex items-center rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isCompact ? 'mx-auto h-10 w-10 justify-center' : 'w-full justify-between px-2.5 py-1.5'
                  } ${
                    activeSection === 'chat'
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!isCompact && <span>Team Chat</span>}
                  </span>
                  {!isCompact && (
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {chatCount}
                    </span>
                  )}
                </button>
              </>
            )}
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-3.5 space-y-1">
            {!isCompact && (
              <button
                type="button"
                data-testid="sidebar-section-toggle-categories"
                aria-expanded={!collapsedSections.categories}
                onClick={() => onToggleSectionCollapsed('categories')}
                className="flex w-full items-center justify-between rounded px-2 py-1 text-xs font-medium text-slate-400 dark:text-slate-500 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              >
                <span>Categories</span>
                {collapsedSections.categories ? (
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}

            {(isCompact || !collapsedSections.categories) && (
              <>

            {isCompact ? (
              <button
                type="button"
                aria-label={`All Categories (${completedCount}/${totalCount} · ${overallPercentage}%)`}
                title={`All Categories · ${completedCount}/${totalCount} (${overallPercentage}%)`}
                onClick={() => {
                  onSelectSection('tasks');
                  onSelectCategory('All');
                }}
                className={`mx-auto flex h-10 w-10 flex-col items-center justify-center gap-1 rounded-md transition-colors ${
                  isTasksSection && filters.category === 'All'
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Folder className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="h-1 w-5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <span
                    className="block h-full bg-blue-600 dark:bg-blue-500"
                    style={{ width: `${overallPercentage}%` }}
                  />
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onSelectSection('tasks');
                  onSelectCategory('All');
                  onCloseMobile();
                }}
                className={`flex w-full flex-col gap-1 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                  isTasksSection && filters.category === 'All'
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2 whitespace-nowrap">
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Folder
                      className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500"
                      aria-hidden="true"
                    />
                    <span className="truncate">All Categories</span>
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                    {completedCount}/{totalCount} · {overallPercentage}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`All Categories completion: ${overallPercentage}%`}
                  aria-valuenow={overallPercentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      overallPercentage === 100 && totalCount > 0
                        ? 'bg-emerald-600 dark:bg-emerald-500'
                        : 'bg-blue-600 dark:bg-blue-500'
                    }`}
                    style={{ width: `${overallPercentage}%` }}
                  />
                </div>
              </button>
            )}

            {categoryProgress.map(({ category, total, completed, percentage }) => {
              const isSelected = isTasksSection && filters.category === category;
              const isComplete = total > 0 && percentage === 100;
              const canRemove = categories.length > 1;

              if (isCompact) {
                return (
                  <button
                    key={category}
                    type="button"
                    data-testid={`sidebar-category-${category}`}
                    aria-label={`${category} (${completed}/${total} · ${percentage}%)`}
                    title={`${category} · ${completed}/${total} (${percentage}%)`}
                    onClick={() => {
                      onSelectSection('tasks');
                      onSelectCategory(category);
                    }}
                    className={`mx-auto flex h-10 w-10 flex-col items-center justify-center gap-1 rounded-md transition-colors ${
                      isSelected
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Folder className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="h-1 w-5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <span
                        className={`block h-full ${
                          isComplete
                            ? 'bg-emerald-600 dark:bg-emerald-500'
                            : 'bg-blue-600 dark:bg-blue-500'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </span>
                  </button>
                );
              }

              return (
                <div
                  key={category}
                  className={`group flex w-full flex-col gap-1 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                    isSelected
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1.5">
                    <button
                      type="button"
                      data-testid={`sidebar-category-${category}`}
                      onClick={() => {
                        onSelectSection('tasks');
                        onSelectCategory(category);
                        onCloseMobile();
                      }}
                      className="flex flex-1 items-center justify-between gap-2 min-w-0 text-left whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Folder
                          className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500"
                          aria-hidden="true"
                        />
                        <span className="truncate">{category}</span>
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {completed}/{total} · {percentage}%
                      </span>
                    </button>

                    {canRemove && (
                      <button
                        type="button"
                        data-testid={`remove-category-${category}`}
                        aria-label={`Remove category ${category}`}
                        title={`Remove ${category}`}
                        onClick={() => onRemoveCategory(category)}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 dark:text-slate-500 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 hover:bg-red-50 dark:hover:bg-red-950/60 hover:text-red-600 dark:hover:text-red-400 transition-opacity focus-visible:outline-2 focus-visible:outline-blue-600"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`${category} completion: ${percentage}% (${completed} of ${total} completed)`}
                    aria-valuenow={percentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    data-testid={`category-progress-${category}`}
                    className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800"
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isComplete
                          ? 'bg-emerald-600 dark:bg-emerald-500'
                          : 'bg-blue-600 dark:bg-blue-500'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}

            {!isCompact && addingCategory ? (
              <form
                onSubmit={handleCreateCategory}
                noValidate
                className="mt-2 space-y-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-2.5"
              >
                <label htmlFor="new-category-name" className="sr-only">
                  New category name
                </label>
                <input
                  id="new-category-name"
                  type="text"
                  autoFocus
                  value={newCategoryName}
                  onChange={(e) => {
                    setNewCategoryName(e.target.value);
                    if (categoryError) setCategoryError(null);
                  }}
                  placeholder="Category name..."
                  aria-invalid={categoryError ? 'true' : 'false'}
                  className="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 focus:outline-none"
                />
                {categoryError && (
                  <p role="alert" className="text-[11px] font-medium text-red-600 dark:text-red-400">
                    {categoryError}
                  </p>
                )}
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCategory(false);
                      setNewCategoryName('');
                      setCategoryError(null);
                    }}
                    className="rounded px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    Add
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                aria-label="Add category"
                title="Add category"
                onClick={() => {
                  if (isCompact) {
                    onToggleCollapsed();
                  }
                  setAddingCategory(true);
                  setCategoryError(null);
                }}
                className={`mt-1 flex items-center rounded-md text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors whitespace-nowrap ${
                  isCompact ? 'mx-auto h-9 w-10 justify-center' : 'w-full gap-2 px-2.5 py-2'
                }`}
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {!isCompact && <span>Add category</span>}
              </button>
            )}
              </>
            )}
          </div>

          {canSeeAdminNav && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-3.5 space-y-0.5">
              {!isCompact && (
                <button
                  type="button"
                  data-testid="sidebar-section-toggle-admin"
                  aria-expanded={!collapsedSections.admin}
                  onClick={() => onToggleSectionCollapsed('admin')}
                  className="flex w-full items-center justify-between rounded px-2 py-1 text-xs font-medium text-slate-400 dark:text-slate-500 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                >
                  <span>Administration</span>
                  {collapsedSections.admin ? (
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              )}
              {(isCompact || !collapsedSections.admin) && (
                <button
                  type="button"
                  data-testid="nav-admin-panel"
                  aria-label="Admin Panel"
                  title="Admin Panel"
                  onClick={() => {
                    onSelectSection('admin');
                    onCloseMobile();
                  }}
                  className={`flex items-center rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isCompact ? 'mx-auto h-10 w-10 justify-center' : 'w-full justify-between px-2.5 py-1.5'
                  } ${
                    activeSection === 'admin'
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!isCompact && <span>Admin Panel</span>}
                  </span>
                  {!isCompact && (
                    <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                      {isAdmin ? 'DB' : 'Auth'}
                    </span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className={`border-t border-slate-200 dark:border-slate-800 py-2.5 shrink-0 ${isCompact ? 'px-2' : 'px-3.5'}`}>
        {isCompact ? (
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={onOpenShortcuts}
              aria-label="Keyboard Shortcuts"
              title="Keyboard Shortcuts (?)"
              className="inline-flex h-9 w-10 items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              onOpenShortcuts();
              onCloseMobile();
            }}
            className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
          >
            <span className="flex items-center gap-2">
              <Keyboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Keyboard Shortcuts</span>
            </span>
            <kbd
              aria-hidden="true"
              className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400"
            >
              ?
            </kbd>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        data-testid="desktop-sidebar"
        data-collapsed={collapsed ? 'true' : 'false'}
        className={`hidden lg:block lg:shrink-0 transition-[width] duration-200 ${
          collapsed ? 'lg:w-[72px]' : 'lg:w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(collapsed)}</div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-900/30 dark:bg-black/60 transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full w-72 max-w-[85vw]">
            {renderNavContent(false)}
          </div>
        </div>
      )}
    </>
  );
}
