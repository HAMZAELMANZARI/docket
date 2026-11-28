import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Flame,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Task, TeamMember } from '../types/task';
import type { ThemeMode } from '../utils/storage';
import {
  buildCompletionHistory30Days,
  computeCategoryProgress,
  computeTaskStats,
  computeTeamWorkload,
} from '../utils/taskLogic';

interface AnalyticsPanelProps {
  tasks: readonly Task[];
  teamMembers: readonly TeamMember[];
  categories: readonly string[];
  theme: ThemeMode;
  now: Date;
  onBackToTasks: () => void;
}

type ChartSeriesMode = 'both' | 'daily' | 'cumulative';

export function AnalyticsPanel({
  tasks,
  teamMembers,
  categories,
  theme,
  now,
  onBackToTasks,
}: AnalyticsPanelProps) {
  const [seriesMode, setSeriesMode] = useState<ChartSeriesMode>('both');

  const history = useMemo(
    () => buildCompletionHistory30Days(tasks, now),
    [tasks, now],
  );
  const stats = useMemo(() => computeTaskStats(tasks), [tasks]);
  const categoryProgress = useMemo(
    () => computeCategoryProgress(tasks, categories),
    [tasks, categories],
  );
  const teamWorkload = useMemo(
    () => computeTeamWorkload(tasks, teamMembers),
    [tasks, teamMembers],
  );

  const summary = useMemo(() => {
    const total30d = history.reduce((sum, pt) => sum + pt.completed, 0);
    const dailyAvg = (total30d / 30).toFixed(1);
    let peak = history[0] ?? { label: '—', completed: 0 };
    for (const point of history) {
      if (point.completed >= peak.completed) {
        peak = point;
      }
    }
    const activeDays = history.filter((pt) => pt.completed > 0).length;
    return { total30d, dailyAvg, peak, activeDays };
  }, [history]);

  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const axisTickColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#cbd5e1';
  const tooltipText = isDark ? '#f1f5f9' : '#0f172a';

  return (
    <div data-testid="analytics-panel" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Productivity Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            30-day completion velocity, category progress, and team responsibility balance.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToTasks}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Tasks</span>
        </button>
      </div>

      {/* 4-column metric strip */}
      <section
        aria-label="30-day productivity summary"
        className="grid grid-cols-2 lg:grid-cols-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden"
      >
        <div className="px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              30-Day Completed
            </span>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <p
            data-testid="analytics-30d-total"
            className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100"
          >
            {summary.total30d}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Across {summary.activeDays} active {summary.activeDays === 1 ? 'day' : 'days'}
          </p>
        </div>

        <div className="px-4 py-3.5 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Daily Average
            </span>
            <CalendarDays className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {summary.dailyAvg}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Tasks finished per day
          </p>
        </div>

        <div className="px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Peak Output Day
            </span>
            <Flame className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" aria-hidden="true" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {summary.peak.completed}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {summary.peak.completed > 0 ? `On ${summary.peak.label}` : 'Complete a task to log'}
          </p>
        </div>

        <div className="px-4 py-3.5 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Overall Completion
            </span>
            <TrendingUp className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {stats.completionRate}%
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {stats.completed} of {stats.total} total tasks
          </p>
        </div>
      </section>

      {/* Recharts 30-Day Completion History Line Chart */}
      <section
        aria-label="30-day task completion history chart"
        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Task Completion History (Last 30 Days)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tracks daily completed tasks alongside cumulative progress over the rolling 30-day window.
            </p>
          </div>

          <div
            role="group"
            aria-label="Chart series display"
            className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-800 p-1"
          >
            {(
              [
                { id: 'both', label: 'Both' },
                { id: 'daily', label: 'Daily' },
                { id: 'cumulative', label: 'Cumulative' },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={seriesMode === option.id}
                onClick={() => setSeriesMode(option.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  seriesMode === option.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div data-testid="analytics-chart" className="h-72 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={history}
              margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisTickColor, fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: gridStroke }}
                interval={4}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: axisTickColor, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={36}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: tooltipBg,
                  borderColor: tooltipBorder,
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: tooltipText,
                }}
                labelStyle={{ fontWeight: 600, marginBottom: 4 }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              {(seriesMode === 'both' || seriesMode === 'daily') && (
                <Line
                  type="monotone"
                  dataKey="completed"
                  name="Completed that day"
                  stroke={isDark ? '#60a5fa' : '#2563eb'}
                  strokeWidth={2.25}
                  dot={{ r: 2.5 }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                />
              )}
              {(seriesMode === 'both' || seriesMode === 'cumulative') && (
                <Line
                  type="monotone"
                  dataKey="cumulativeCompleted"
                  name="Cumulative completed"
                  stroke={isDark ? '#34d399' : '#059669'}
                  strokeWidth={2}
                  strokeDasharray="4 3"
                  dot={false}
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Secondary Breakdown: Categories + Team Workload */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          aria-label="Category completion breakdown"
          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3.5"
        >
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Completion by Category
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Percentage of completed tasks across workspace categories.
            </p>
          </div>

          <div className="space-y-3">
            {categoryProgress.map((item) => (
              <div key={item.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {item.category}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {item.completed}/{item.total} ({item.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      item.total > 0 && item.percentage === 100
                        ? 'bg-emerald-600 dark:bg-emerald-500'
                        : 'bg-blue-600 dark:bg-blue-500'
                    }`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-label="Team responsibility workload"
          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3.5"
        >
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Team Responsibility Breakdown
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Assigned workload and delivery rate across collaborators.
            </p>
          </div>

          {teamWorkload.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {teamWorkload.map((member) => (
                <div key={member.memberId} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-medium text-slate-800 dark:text-slate-100">
                        {member.name}
                      </span>
                      <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {member.responsibility}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                      {member.completed}/{member.total} done
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
                      style={{ width: `${member.completionRate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add collaborators in the Team section to track responsibility ownership.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
