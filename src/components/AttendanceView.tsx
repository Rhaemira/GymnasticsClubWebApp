import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { api } from '../api';
import type { Athlete, Attendance, GymClass } from '../types';

interface AttendanceViewProps {
  scheduleDelete: (label: string, action: () => Promise<void>) => void;
}

function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AttendanceView({ scheduleDelete }: AttendanceViewProps) {
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [detailRecord, setDetailRecord] = useState<Attendance | null>(null);
  const [editingRecord, setEditingRecord] = useState<Attendance | null>(null);
  const [showingAddModal, setShowingAddModal] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [attendanceRows, athleteRows, classRows] = await Promise.all([
        api.getAttendance(),
        api.getAthletes(),
        api.getClasses(),
      ]);
      setAttendance(attendanceRows);
      setAthletes(athleteRows);
      setClasses(classRows);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load attendance.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredAttendance = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return attendance.filter(
      (a) =>
        !q ||
        a.athlete.fullName.toLowerCase().includes(q) ||
        a.gymClass.name.toLowerCase().includes(q),
    );
  }, [attendance, searchText]);

  const stats = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfWeek = startOfToday - now.getDay() * 86_400_000;
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    let today = 0;
    let week = 0;
    let month = 0;

    for (const item of filteredAttendance) {
      const ts = Date.parse(item.attendedOn);
      if (!Number.isFinite(ts)) continue;
      if (ts >= startOfToday) today += 1;
      if (ts >= startOfWeek) week += 1;
      if (ts >= startOfMonth) month += 1;
    }

    return { today, week, month, total: filteredAttendance.length };
  }, [filteredAttendance]);

  const handleDelete = (record: Attendance) => {
    scheduleDelete(`Delete ${record.athlete.fullName}'s attendance?`, async () => {
      try {
        await api.deleteAttendance(record.id);
        setAttendance((prev) => prev.filter((r) => r.id !== record.id));
        if (detailRecord?.id === record.id) setDetailRecord(null);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Could not delete attendance.');
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-28 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-600 text-white shadow-md shadow-purple-600/25">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance</h1>
            <p className="text-sm text-slate-500">{filteredAttendance.length} attendance records</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowingAddModal(true)}
          className="flex cursor-pointer items-center gap-1.5 rounded-2xl bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-purple-600/25 transition hover:bg-purple-700"
        >
          <Plus className="h-4 w-4" />
          <span>Record</span>
        </button>
      </div>

      <div className="relative mb-5">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-purple-600" />
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search athlete or class…"
          className="w-full rounded-2xl border border-white/80 bg-white/75 py-3 pr-4 pl-11 text-sm text-slate-900 shadow-sm backdrop-blur-xl outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-500/15"
        />
      </div>

      {/* AttendanceStatsCard */}
      <section className="mb-6 rounded-3xl bg-white/80 p-6 shadow-md shadow-slate-900/5 ring-1 ring-white/80 backdrop-blur-xl">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-purple-500/15 text-purple-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="text-4xl font-bold tabular-nums text-slate-900">{stats.total}</p>
          <p className="mt-1 text-sm font-semibold text-slate-500">Attendance Records</p>
        </div>

        <div className="my-5 h-px bg-slate-200/70" />

        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-xs text-slate-500">Today</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-900">{stats.today}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">This Week</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-900">{stats.week}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">This Month</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-900">{stats.month}</p>
          </div>
        </div>
      </section>

      {errorMessage && (
        <div className="mb-4 flex items-center justify-between rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{errorMessage}</span>
          <button type="button" onClick={() => setErrorMessage(null)} className="cursor-pointer font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {isLoading && attendance.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading attendance…</div>
      ) : filteredAttendance.length === 0 ? (
        <div className="rounded-3xl bg-white/80 p-12 text-center shadow-sm ring-1 ring-slate-900/5 backdrop-blur">
          <p className="text-base font-semibold text-slate-800">No Attendance Yet</p>
          <p className="mt-1 text-sm text-slate-500">
            {searchText ? 'Try a different search.' : 'Record your first training session.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAttendance.map((record) => (
            <div
              key={record.id}
              onClick={() => setDetailRecord(record)}
              className="flex cursor-pointer items-center justify-between rounded-2xl bg-white/80 p-4 shadow-sm ring-1 ring-white/80 backdrop-blur-xl transition hover:bg-white hover:shadow-md"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-purple-500/12 text-purple-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-900">
                    {record.athlete.fullName}
                  </p>
                  <p className="truncate text-xs text-slate-500">{record.gymClass.name}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="hidden text-xs text-slate-500 sm:inline">
                  {new Date(record.attendedOn).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingRecord(record);
                  }}
                  title="Edit attendance"
                  className="cursor-pointer rounded-xl p-2 text-slate-400 transition hover:bg-purple-50 hover:text-purple-600"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(record);
                  }}
                  title="Delete attendance"
                  className="cursor-pointer rounded-xl p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {detailRecord && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDetailRecord(null)}
                className="cursor-pointer rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-col items-center py-4 text-center">
              <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-purple-500/15 text-purple-600">
                <CheckCircle2 className="h-10 w-10" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">{detailRecord.athlete.fullName}</h2>
              <p className="mt-1 text-sm text-slate-500">{detailRecord.gymClass.name}</p>
            </div>
            <div className="mt-4 rounded-2xl bg-slate-50 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-500">
                  <Clock className="h-4 w-4 text-purple-600" />
                  Attended On
                </span>
                <span className="font-semibold text-slate-900">
                  {new Date(detailRecord.attendedOn).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {(showingAddModal || editingRecord) && (
        <AttendanceFormModal
          record={editingRecord}
          athletes={athletes}
          classes={classes}
          onClose={() => {
            setShowingAddModal(false);
            setEditingRecord(null);
          }}
          onSave={async (payload) => {
            if (editingRecord) {
              const updated = await api.updateAttendance(editingRecord.id, payload);
              setAttendance((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
            } else {
              const created = await api.createAttendance(payload);
              setAttendance((prev) => [created, ...prev]);
            }
            setShowingAddModal(false);
            setEditingRecord(null);
          }}
        />
      )}
    </div>
  );
}

function AttendanceFormModal({
  record,
  athletes,
  classes,
  onClose,
  onSave,
}: {
  record: Attendance | null;
  athletes: Athlete[];
  classes: GymClass[];
  onClose: () => void;
  onSave: (payload: { athleteID: string; classID: string; attendedOn: string }) => Promise<void>;
}) {
  const [athleteID, setAthleteID] = useState(record?.athlete.id ?? athletes[0]?.id ?? '');
  const [classID, setClassID] = useState(record?.gymClass.id ?? classes[0]?.id ?? '');
  const [attendedOn, setAttendedOn] = useState(
    record ? toDatetimeLocalValue(record.attendedOn) : toDatetimeLocalValue(new Date().toISOString()),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!athleteID || !classID) {
      setError('Choose an available athlete and class.');
      return;
    }
    const parsedDate = Date.parse(attendedOn);
    if (!Number.isFinite(parsedDate)) {
      setError('Enter a valid date and time.');
      return;
    }
    if (parsedDate > Date.now() + 300_000) {
      setError('Attendance date cannot be in the future.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        athleteID,
        classID,
        attendedOn: new Date(parsedDate).toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save attendance.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {record ? 'Edit Attendance' : 'Record Attendance'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Athlete
            </label>
            <select
              value={athleteID}
              onChange={(e) => setAthleteID(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/15"
            >
              {athletes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Class
            </label>
            <select
              value={classID}
              onChange={(e) => setClassID(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/15"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Date & Time
            </label>
            <input
              type="datetime-local"
              value={attendedOn}
              onChange={(e) => setAttendedOn(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/15"
            />
          </div>

          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || athletes.length === 0 || classes.length === 0}
              className="cursor-pointer rounded-xl bg-purple-600 px-5 py-2 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
