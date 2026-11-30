import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, Pencil, Plus, Search, Trash2, UserCheck, Users, X } from 'lucide-react';
import { api } from '../api';
import type { Coach, GymClass } from '../types';

interface ClassesViewProps {
  scheduleDelete: (label: string, action: () => Promise<void>) => void;
  onOpenEnrollments: () => void;
}

export function ClassesView({ scheduleDelete, onOpenEnrollments }: ClassesViewProps) {
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [detailClass, setDetailClass] = useState<GymClass | null>(null);
  const [editingClass, setEditingClass] = useState<GymClass | null>(null);
  const [showingAddModal, setShowingAddModal] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [classList, coachList] = await Promise.all([api.getClasses(), api.getCoaches()]);
      setClasses(classList);
      setCoaches(coachList);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load classes.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredClasses = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return classes.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.coach.fullName.toLowerCase().includes(q),
    );
  }, [classes, searchText]);

  const handleDelete = (gymClass: GymClass) => {
    scheduleDelete(`Delete ${gymClass.name}?`, async () => {
      try {
        await api.deleteClass(gymClass.id);
        setClasses((prev) => prev.filter((c) => c.id !== gymClass.id));
        if (detailClass?.id === gymClass.id) setDetailClass(null);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Could not delete class.');
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-28 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-md shadow-orange-500/25">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Classes</h1>
            <p className="text-sm text-slate-500">{filteredClasses.length} active classes</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenEnrollments}
            className="flex cursor-pointer items-center gap-1.5 rounded-2xl bg-white/85 px-3.5 py-2.5 text-sm font-semibold text-orange-600 shadow-sm ring-1 ring-orange-500/20 transition hover:bg-white"
          >
            <UserCheck className="h-4 w-4" />
            <span>Enrollments</span>
          </button>
          <button
            type="button"
            onClick={() => setShowingAddModal(true)}
            className="flex cursor-pointer items-center gap-1.5 rounded-2xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition hover:bg-orange-600"
          >
            <Plus className="h-4 w-4" />
            <span>Add Class</span>
          </button>
        </div>
      </div>

      <div className="relative mb-5">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-orange-500" />
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search classes or coaches…"
          className="w-full rounded-2xl border border-white/80 bg-white/75 py-3 pr-4 pl-11 text-sm text-slate-900 shadow-sm backdrop-blur-xl outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15"
        />
      </div>

      {errorMessage && (
        <div className="mb-4 flex items-center justify-between rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{errorMessage}</span>
          <button type="button" onClick={() => setErrorMessage(null)} className="cursor-pointer font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {isLoading && classes.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading classes…</div>
      ) : filteredClasses.length === 0 ? (
        <div className="rounded-3xl bg-white/80 p-12 text-center shadow-sm ring-1 ring-slate-900/5 backdrop-blur">
          <p className="text-base font-semibold text-slate-800">No Classes</p>
          <p className="mt-1 text-sm text-slate-500">
            {searchText ? 'Try a different search.' : 'Create your first class.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredClasses.map((gymClass) => (
            <div
              key={gymClass.id}
              onClick={() => setDetailClass(gymClass)}
              className="flex cursor-pointer items-center justify-between rounded-2xl bg-white/80 p-4 shadow-sm ring-1 ring-white/80 backdrop-blur-xl transition hover:bg-white hover:shadow-md"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-500/12 text-orange-600">
                  <Calendar className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-900">{gymClass.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    Coach: {gymClass.coach.fullName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-orange-500/12 px-2.5 py-1 text-xs font-bold tabular-nums text-orange-700">
                  Cap {gymClass.capacity}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingClass(gymClass);
                  }}
                  title="Edit class"
                  className="cursor-pointer rounded-xl p-2 text-slate-400 transition hover:bg-orange-50 hover:text-orange-600"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(gymClass);
                  }}
                  title="Delete class"
                  className="cursor-pointer rounded-xl p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {detailClass && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDetailClass(null)}
                className="cursor-pointer rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-col items-center py-4 text-center">
              <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-orange-500/15 text-orange-600">
                <Calendar className="h-10 w-10" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">{detailClass.name}</h2>
              <p className="mt-1 text-sm text-slate-500">Gymnastics Class</p>
            </div>
            <div className="mt-4 divide-y divide-slate-100 rounded-2xl bg-slate-50 p-4">
              <div className="flex items-center justify-between py-2.5 text-sm">
                <span className="flex items-center gap-2 text-slate-500">
                  <Users className="h-4 w-4 text-orange-500" />
                  Coach
                </span>
                <span className="font-semibold text-slate-900">{detailClass.coach.fullName}</span>
              </div>
              <div className="flex items-center justify-between py-2.5 text-sm">
                <span className="flex items-center gap-2 text-slate-500">
                  <UserCheck className="h-4 w-4 text-orange-500" />
                  Capacity
                </span>
                <span className="font-semibold text-slate-900">{detailClass.capacity} Athletes</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {(showingAddModal || editingClass) && (
        <ClassFormModal
          gymClass={editingClass}
          coaches={coaches}
          onClose={() => {
            setShowingAddModal(false);
            setEditingClass(null);
          }}
          onSave={async (payload) => {
            if (editingClass) {
              const updated = await api.updateClass(editingClass.id, payload);
              setClasses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
            } else {
              const created = await api.createClass(payload);
              setClasses((prev) => [...prev, created]);
            }
            setShowingAddModal(false);
            setEditingClass(null);
          }}
        />
      )}
    </div>
  );
}

function ClassFormModal({
  gymClass,
  coaches,
  onClose,
  onSave,
}: {
  gymClass: GymClass | null;
  coaches: Coach[];
  onClose: () => void;
  onSave: (payload: { name: string; capacity: number; coach_id: string }) => Promise<void>;
}) {
  const [name, setName] = useState(gymClass?.name ?? '');
  const [capacity, setCapacity] = useState(String(gymClass?.capacity ?? 12));
  const [coachId, setCoachId] = useState(gymClass?.coach.id ?? coaches[0]?.id ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = name.trim();
    const parsedCap = Number.parseInt(capacity, 10);
    if (cleanedName.length < 2 || cleanedName.length > 100) {
      setError('Class name must contain between 2 and 100 non-whitespace characters.');
      return;
    }
    if (!Number.isInteger(parsedCap) || parsedCap < 1 || parsedCap > 500) {
      setError('Class capacity must be between 1 and 500.');
      return;
    }
    if (!coachId) {
      setError('Please select a coach.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({ name: cleanedName, capacity: parsedCap, coach_id: coachId });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save class.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {gymClass ? 'Edit Class' : 'New Class'}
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
              Class Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Advanced Floor"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Capacity
              </label>
              <input
                type="number"
                min={1}
                max={500}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Coach
              </label>
              <select
                value={coachId}
                onChange={(e) => setCoachId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15"
              >
                {coaches.length === 0 ? (
                  <option value="">No coaches available</option>
                ) : (
                  coaches.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName}
                    </option>
                  ))
                )}
              </select>
            </div>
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
              disabled={saving || coaches.length === 0}
              className="cursor-pointer rounded-xl bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
            >
              {saving ? 'Saving…' : gymClass ? 'Save' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
