import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { api } from '../api';
import type { AnalyticsResponse } from '../types';

export function AnalyticsView({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await api.getAnalytics();
      setData(res);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Analytics unavailable.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const maxLevelCount = Math.max(1, ...(data?.athleteLevels.map((i) => i.count) ?? [1]));
  const maxWorkload = Math.max(1, ...(data?.coachWorkload.map((i) => i.classes) ?? [1]));

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-28 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/80 px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-900/5 transition hover:bg-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Dashboard</span>
        </button>
        <h1 className="text-lg font-bold text-slate-900">Analytics</h1>
        <button
          type="button"
          onClick={() => void load()}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/80 text-slate-600 shadow-sm ring-1 ring-slate-900/5 transition hover:bg-white"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {isLoading && !data ? (
        <div className="py-20 text-center text-sm text-slate-500">Loading analytics…</div>
      ) : errorMessage && !data ? (
        <div className="rounded-3xl bg-white/80 p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-red-600">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-4 cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Retry
          </button>
        </div>
      ) : data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <OverviewStat label="Athletes" value={data.overview.athletes} color="text-blue-600" />
            <OverviewStat label="Coaches" value={data.overview.coaches} color="text-emerald-600" />
            <OverviewStat label="Classes" value={data.overview.classes} color="text-orange-600" />
            <OverviewStat label="Enrollments" value={data.overview.enrollments} color="text-indigo-600" />
            <OverviewStat label="Attendance" value={data.overview.attendance} color="text-purple-600" />
          </div>

          {data.athleteLevels.length > 0 && (
            <section className="rounded-3xl bg-white/80 p-6 shadow-md shadow-slate-900/5 ring-1 ring-white/80 backdrop-blur-xl">
              <h2 className="mb-4 text-base font-bold text-slate-900">Athlete levels</h2>
              <div className="space-y-3">
                {data.athleteLevels.map((item) => (
                  <div key={item.level} className="flex items-center gap-3">
                    <span className="w-28 text-sm font-medium text-slate-700">{item.level}</span>
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200/70">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-blue-400"
                        style={{ width: `${Math.round((item.count / maxLevelCount) * 100)}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-xs font-bold tabular-nums text-slate-600">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {data.coachWorkload.length > 0 && (
            <section className="rounded-3xl bg-white/80 p-6 shadow-md shadow-slate-900/5 ring-1 ring-white/80 backdrop-blur-xl">
              <h2 className="mb-4 text-base font-bold text-slate-900">Coach workload</h2>
              <div className="space-y-3">
                {data.coachWorkload.map((item) => (
                  <div key={item.coach} className="flex items-center gap-3">
                    <span className="w-36 truncate text-sm font-medium text-slate-700">{item.coach}</span>
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200/70">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400"
                        style={{ width: `${Math.round((item.classes / maxWorkload) * 100)}%` }}
                      />
                    </div>
                    <span className="w-16 text-right text-xs font-bold tabular-nums text-slate-600">
                      {item.classes} {item.classes === 1 ? 'class' : 'classes'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {data.classUtilization.length > 0 && (
            <section className="rounded-3xl bg-white/80 p-6 shadow-md shadow-slate-900/5 ring-1 ring-white/80 backdrop-blur-xl">
              <h2 className="mb-4 text-base font-bold text-slate-900">Class capacity</h2>
              <div className="space-y-4">
                {data.classUtilization.map((item) => {
                  const ratio = item.capacity > 0 ? Math.min(1, item.enrolled / item.capacity) : 0;
                  const isFull = item.enrolled >= item.capacity;
                  return (
                    <div key={item.className} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-800">{item.className}</span>
                        <span className="text-xs font-semibold tabular-nums text-slate-500">
                          {item.enrolled} / {item.capacity}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                        <div
                          className={`h-full rounded-full ${isFull ? 'bg-orange-500' : 'bg-indigo-600'}`}
                          style={{ width: `${Math.round(ratio * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      ) : null}
    </div>
  );
}

function OverviewStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-2xl bg-white/80 p-4 shadow-sm ring-1 ring-white/80 backdrop-blur-xl">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold tabular-nums ${color}`}>{value}</p>
    </div>
  );
}
