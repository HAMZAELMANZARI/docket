import { useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Maximize2,
  X,
} from 'lucide-react';
import type { Task } from '../types/task';

interface FocusModeViewProps {
  task: Task | null;
  activeCount: number;
  currentActiveIndex: number;
  onCompleteTask: (taskId: string) => void;
  onStepTask: (direction: -1 | 1) => void;
  onExitFocusMode: () => void;
}

export function FocusModeView({
  task,
  activeCount,
  currentActiveIndex,
  onCompleteTask,
  onStepTask,
  onExitFocusMode,
}: FocusModeViewProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onExitFocusMode();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onExitFocusMode]);

  return (
    <div
      data-testid="focus-mode-view"
      className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col"
    >
      <header className="flex h-16 items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-8">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              Focus Mode
            </h1>
            {activeCount > 0 && currentActiveIndex >= 0 && (
              <p
                data-testid="focus-position"
                className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400"
              >
                Task {currentActiveIndex + 1} of {activeCount} active
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          data-testid="exit-focus-mode-btn"
          onClick={onExitFocusMode}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 sm:px-3.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          <span>Exit Focus</span>
          <kbd
            aria-hidden="true"
            className="hidden sm:inline-flex items-center rounded border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400"
          >
            Esc
          </kbd>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-8 sm:py-12">
        <div className="w-full max-w-2xl">
          {task ? (
            <section
              aria-label="Focused active task"
              data-testid="focus-task-card"
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-xs space-y-8"
            >
              <div className="space-y-4">
                <h2
                  data-testid="focus-task-title"
                  className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight text-balance break-words"
                >
                  {task.title}
                </h2>

                {task.notes ? (
                  <p
                    data-testid="focus-task-notes"
                    className="text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300 break-words whitespace-pre-wrap"
                  >
                    {task.notes}
                  </p>
                ) : (
                  <p className="text-sm text-slate-400 dark:text-slate-500">
                    No additional notes for this task. Stay with one step until done.
                  </p>
                )}
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 dark:border-slate-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="focus-prev-btn"
                    disabled={activeCount <= 1}
                    onClick={() => onStepTask(-1)}
                    aria-label="Previous active task"
                    className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Previous</span>
                  </button>

                  <button
                    type="button"
                    data-testid="focus-next-btn"
                    disabled={activeCount <= 1}
                    onClick={() => onStepTask(1)}
                    aria-label="Next active task"
                    className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  data-testid="focus-complete-btn"
                  onClick={() => onCompleteTask(task.id)}
                  className="inline-flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white hover:bg-blue-700 active:bg-blue-800 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                  <span>{task.completed ? 'Completed' : 'Complete Task'}</span>
                </button>
              </div>
            </section>
          ) : (
            <section
              aria-label="All tasks completed"
              data-testid="focus-empty-state"
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-12 text-center space-y-5"
            >
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                  All active tasks completed
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Nothing left in your active queue. Return to the workspace to add or review tasks.
                </p>
              </div>
              <button
                type="button"
                onClick={onExitFocusMode}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Return to Tasks</span>
              </button>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
