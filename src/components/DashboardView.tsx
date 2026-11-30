import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  LineChart,
  PieChart,
  RefreshCw,
  Settings,
  Users,
} from 'lucide-react';
import { api } from '../api';
import type { Attendance, DashboardStats } from '../types';

interface DashboardViewProps {
  onOpenAnalytics: () => void;
  onOpenSettings: () => void;
}

const DONUT_COLORS = [
  '#3b82f6', // athletes blue
  '#f97316', // classes orange
  '#10b981', // coaches green
  '#a855f7', // attendance purple
  '#6366f1', // dashboard indigo
];

function formatAttendanceLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (isToday) return `Today, ${timeStr}`;
  const dateStr = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return `${dateStr}, ${timeStr}`;
}

export function DashboardView({ onOpenAnalytics, onOpenSettings }: DashboardViewProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedClassName, setSelectedClassName] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [reportsData, attendanceData] = await Promise.all([
        api.getReports(),
        api.getAttendance(),
      ]);
      setStats(reportsData);
      setAttendance(attendanceData);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good Morning';
    if (hour >= 12 && hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const dateString = useMemo(() => {
    return new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }, []);

  const recentActivity = useMemo(() => {
    return [...attendance]
      .sort((a, b) => Date.parse(b.attendedOn) - Date.parse(a.attendedOn))
      .slice(0, 5);
  }, [attendance]);

  const classCounts = useMemo(() => {
    const tally = new Map<string, number>();
    for (const record of attendance) {
      tally.set(record.gymClass.name, (tally.get(record.gymClass.name) ?? 0) + 1);
    }
    return Array.from(tally.entries())
      .map(([className, count]) => ({ className, count }))
      .sort((a, b) => b.count - a.count);
  }, [attendance]);

  const totalAttendance = useMemo(
    () => classCounts.reduce((acc, item) => acc + item.count, 0),
    [classCounts],
  );

  const donutSegments = useMemo(() => {
    if (totalAttendance === 0) return [];
    const radius = 70;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return classCounts.map((item, idx) => {
      const fraction = item.count / totalAttendance;
      const gap = classCounts.length > 1 ? 4 : 0;
      const dashLength = Math.max(0, fraction * circumference - gap);
      const seg = {
        ...item,
        color: DONUT_COLORS[idx % DONUT_COLORS.length],
        dashArray: `${dashLength} ${circumference}`,
        dashOffset: -offset,
      };
      offset += fraction * circumference;
      return seg;
    });
  }, [classCounts, totalAttendance]);

  const selectedSegment = classCounts.find((c) => c.className === selectedClassName) ?? null;

  const barItems = stats
    ? [
        { title: 'Athletes', value: stats.totalAthletes, color: 'from-blue-500 to-blue-400/70', dot: 'bg-blue-500' },
        { title: 'Coaches', value: stats.totalCoaches, color: 'from-emerald-500 to-emerald-400/70', dot: 'bg-emerald-500' },
        { title: 'Classes', value: stats.totalClasses, color: 'from-orange-500 to-orange-400/70', dot: 'bg-orange-500' },
        { title: 'Attendance', value: stats.totalAttendanceRecords, color: 'from-purple-500 to-purple-400/70', dot: 'bg-purple-500' },
      ]
    : [];

  const maxBarValue = Math.max(1, ...barItems.map((i) => i.value));

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-28 sm:px-6">
      {/* Top Toolbar */}
      <div className="mb-4 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
          Dashboard
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadDashboard()}
            title="Refresh dashboard"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/75 text-slate-600 shadow-sm ring-1 ring-slate-900/5 backdrop-blur transition hover:bg-white hover:text-indigo-600"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onOpenAnalytics}
            title="Analytics"
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/75 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-slate-900/5 backdrop-blur transition hover:bg-white hover:text-indigo-600"
          >
            <LineChart className="h-4 w-4 text-indigo-600" />
            <span>Analytics</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/75 text-slate-600 shadow-sm ring-1 ring-slate-900/5 backdrop-blur transition hover:bg-white hover:text-indigo-600"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Header */}
      <div className="mb-7">
        <p className="text-sm font-semibold text-slate-500">{greeting}</p>
        <div className="mt-1 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/25">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Gymnastics Club</h1>
            <p className="text-sm text-slate-500">{dateString}</p>
          </div>
        </div>
      </div>

      {isLoading && !stats ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
          <RefreshCw className="mb-3 h-7 w-7 animate-spin text-indigo-500" />
          <p className="text-sm font-medium">Loading dashboard…</p>
        </div>
      ) : errorMessage && !stats ? (
        <div className="rounded-3xl bg-white/80 p-8 text-center shadow-sm ring-1 ring-slate-900/5 backdrop-blur">
          <p className="text-sm font-medium text-red-600">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="mt-4 cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Retry
          </button>
        </div>
      ) : stats ? (
        <div className="space-y-6">
          {/* Metric Cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <MetricCard
              title="Athletes"
              value={stats.totalAthletes}
              icon={<Activity className="h-5 w-5 text-blue-600" />}
              iconBg="bg-blue-500/12"
            />
            <MetricCard
              title="Coaches"
              value={stats.totalCoaches}
              icon={<Users className="h-5 w-5 text-emerald-600" />}
              iconBg="bg-emerald-500/12"
            />
            <MetricCard
              title="Classes"
              value={stats.totalClasses}
              icon={<Calendar className="h-5 w-5 text-orange-600" />}
              iconBg="bg-orange-500/12"
            />
            <MetricCard
              title="Attendance"
              value={stats.totalAttendanceRecords}
              icon={<CheckCircle2 className="h-5 w-5 text-purple-600" />}
              iconBg="bg-purple-500/12"
            />
          </div>

          {/* Club Overview Bar Chart */}
          <section className="rounded-3xl bg-white/80 p-6 shadow-md shadow-slate-900/5 ring-1 ring-white/80 backdrop-blur-xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Club Overview</h2>
              <BarChart3 className="h-5 w-5 text-slate-400" />
            </div>

            <div className="grid h-56 grid-cols-4 items-end gap-4 border-b border-slate-200/70 px-2 pb-2">
              {barItems.map((item) => {
                const heightPct = Math.max(8, Math.round((item.value / maxBarValue) * 100));
                return (
                  <div key={item.title} className="flex h-full flex-col items-center justify-end gap-2">
                    <span className="text-xs font-bold tabular-nums text-slate-700">
                      {item.value}
                    </span>
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-10 rounded-t-xl bg-gradient-to-b ${item.color} shadow-sm transition-all duration-500 sm:w-14`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 grid grid-cols-4 gap-4 px-2 text-center">
              {barItems.map((item) => (
                <div key={item.title} className="flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600">
                  <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                  <span className="truncate">{item.title}</span>
                </div>
              ))}
            </div>
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Recent Activity */}
            <section className="rounded-3xl bg-white/80 p-6 shadow-md shadow-slate-900/5 ring-1 ring-white/80 backdrop-blur-xl">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Recent Activity</h2>
                <Clock className="h-5 w-5 text-slate-400" />
              </div>

              {recentActivity.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">No activity yet</p>
              ) : (
                <div className="space-y-0">
                  {recentActivity.map((record, index) => (
                    <div key={record.id} className="flex items-stretch gap-3.5 py-2.5">
                      <div className="flex w-3 flex-col items-center">
                        <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-purple-600" />
                        {index < recentActivity.length - 1 && (
                          <span className="mt-1 w-0.5 flex-1 bg-slate-200" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {record.athlete.fullName}
                        </p>
                        <p className="truncate text-xs text-slate-500">{record.gymClass.name}</p>
                      </div>
                      <span className="shrink-0 self-center text-xs text-slate-500">
                        {formatAttendanceLabel(record.attendedOn)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Attendance by Class Donut Chart */}
            <section className="rounded-3xl bg-white/80 p-6 shadow-md shadow-slate-900/5 ring-1 ring-white/80 backdrop-blur-xl">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Attendance by Class</h2>
                  <p className="text-xs text-slate-500">
                    {selectedClassName ?? 'Tap a slice or class below'}
                  </p>
                </div>
                <PieChart className="h-5 w-5 text-slate-400" />
              </div>

              {classCounts.length === 0 ? (
                <p className="py-16 text-center text-sm text-slate-500">No attendance recorded yet</p>
              ) : (
                <>
                  <div className="relative mx-auto my-3 flex h-48 w-48 items-center justify-center">
                    <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
                      {donutSegments.map((seg) => {
                        const isDimmed =
                          selectedClassName !== null && selectedClassName !== seg.className;
                        return (
                          <circle
                            key={seg.className}
                            cx="90"
                            cy="90"
                            r="70"
                            fill="transparent"
                            stroke={seg.color}
                            strokeWidth="26"
                            strokeDasharray={seg.dashArray}
                            strokeDashoffset={seg.dashOffset}
                            opacity={isDimmed ? 0.3 : 1}
                            className="cursor-pointer transition-opacity duration-200"
                            onClick={() =>
                              setSelectedClassName((prev) =>
                                prev === seg.className ? null : seg.className,
                              )
                            }
                          />
                        );
                      })}
                    </svg>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-2xl font-bold tabular-nums text-slate-900">
                        {selectedSegment ? selectedSegment.count : totalAttendance}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {selectedSegment ? 'sessions' : 'total'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {classCounts.map((item, idx) => {
                      const color = DONUT_COLORS[idx % DONUT_COLORS.length];
                      const active = selectedClassName === item.className;
                      return (
                        <button
                          key={item.className}
                          type="button"
                          onClick={() =>
                            setSelectedClassName((prev) =>
                              prev === item.className ? null : item.className,
                            )
                          }
                          className={`flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                            active ? 'bg-slate-900/5 font-semibold' : 'hover:bg-slate-900/5'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: color }}
                            />
                            <span className="truncate text-slate-700">{item.className}</span>
                          </span>
                          <span className="ml-2 font-bold tabular-nums text-slate-900">
                            {item.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MetricCard({
  title,
  value,
  icon,
  iconBg,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  iconBg: string;
}) {
  return (
    <div className="rounded-3xl bg-white/80 p-4 shadow-md shadow-slate-900/5 ring-1 ring-white/80 backdrop-blur-xl">
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-2xl ${iconBg}`}>
        {icon}
      </div>
      <p className="text-2xl font-bold tabular-nums text-slate-900">{value}</p>
      <p className="mt-0.5 text-xs font-medium text-slate-500">{title}</p>
    </div>
  );
}
