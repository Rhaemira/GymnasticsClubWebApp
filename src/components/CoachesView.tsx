import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Star, Trash2, Users, X } from 'lucide-react';
import { api } from '../api';
import type { Coach } from '../types';

interface CoachesViewProps {
  scheduleDelete: (label: string, action: () => Promise<void>) => void;
}

export function CoachesView({ scheduleDelete }: CoachesViewProps) {
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [detailCoach, setDetailCoach] = useState<Coach | null>(null);
  const [editingCoach, setEditingCoach] = useState<Coach | null>(null);
  const [showingAddModal, setShowingAddModal] = useState(false);

  const loadCoaches = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const list = await api.getCoaches();
      setCoaches(list);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load coaches.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCoaches();
  }, [loadCoaches]);

  const filteredCoaches = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return coaches.filter(
      (c) =>
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.specialty.toLowerCase().includes(q),
    );
  }, [coaches, searchText]);

  const handleDelete = (coach: Coach) => {
    scheduleDelete(`Delete ${coach.fullName}?`, async () => {
      try {
        await api.deleteCoach(coach.id);
        setCoaches((prev) => prev.filter((c) => c.id !== coach.id));
        if (detailCoach?.id === coach.id) setDetailCoach(null);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Could not delete coach.');
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-28 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/25">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Coaches</h1>
            <p className="text-sm text-slate-500">{filteredCoaches.length} registered coaches</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowingAddModal(true)}
          className="flex cursor-pointer items-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          <span>Add Coach</span>
        </button>
      </div>

      <div className="relative mb-5">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-emerald-600" />
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search coaches or specialties…"
          className="w-full rounded-2xl border border-white/80 bg-white/75 py-3 pr-4 pl-11 text-sm text-slate-900 shadow-sm backdrop-blur-xl outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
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

      {isLoading && coaches.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading coaches…</div>
      ) : filteredCoaches.length === 0 ? (
        <div className="rounded-3xl bg-white/80 p-12 text-center shadow-sm ring-1 ring-slate-900/5 backdrop-blur">
          <p className="text-base font-semibold text-slate-800">No Coaches</p>
          <p className="mt-1 text-sm text-slate-500">
            {searchText ? 'Try a different search.' : 'Add your first coach.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCoaches.map((coach) => (
            <div
              key={coach.id}
              onClick={() => setDetailCoach(coach)}
              className="flex cursor-pointer items-center justify-between rounded-2xl bg-white/80 p-4 shadow-sm ring-1 ring-white/80 backdrop-blur-xl transition hover:bg-white hover:shadow-md"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-600">
                  <Users className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-900">{coach.fullName}</p>
                  <p className="truncate text-xs text-slate-500">{coach.specialty}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingCoach(coach);
                  }}
                  title="Edit coach"
                  className="cursor-pointer rounded-xl p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(coach);
                  }}
                  title="Delete coach"
                  className="cursor-pointer rounded-xl p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {detailCoach && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDetailCoach(null)}
                className="cursor-pointer rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-col items-center py-4 text-center">
              <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
                <Users className="h-10 w-10" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">{detailCoach.fullName}</h2>
              <p className="mt-1 text-sm text-slate-500">Gymnastics Coach</p>
            </div>
            <div className="mt-4 rounded-2xl bg-slate-50 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-500">
                  <Star className="h-4 w-4 text-emerald-600" />
                  Specialty
                </span>
                <span className="font-semibold text-slate-900">{detailCoach.specialty}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {(showingAddModal || editingCoach) && (
        <CoachFormModal
          coach={editingCoach}
          onClose={() => {
            setShowingAddModal(false);
            setEditingCoach(null);
          }}
          onSave={async (payload) => {
            if (editingCoach) {
              const updated = await api.updateCoach(editingCoach.id, payload);
              setCoaches((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
            } else {
              const created = await api.createCoach(payload);
              setCoaches((prev) => [...prev, created]);
            }
            setShowingAddModal(false);
            setEditingCoach(null);
          }}
        />
      )}
    </div>
  );
}

function CoachFormModal({
  coach,
  onClose,
  onSave,
}: {
  coach: Coach | null;
  onClose: () => void;
  onSave: (payload: { fullName: string; specialty: string }) => Promise<void>;
}) {
  const [fullName, setFullName] = useState(coach?.fullName ?? '');
  const [specialty, setSpecialty] = useState(coach?.specialty ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = fullName.trim();
    const cleanedSpecialty = specialty.trim();
    if (cleanedName.length < 2 || cleanedName.length > 100) {
      setError('Coach name must contain between 2 and 100 non-whitespace characters.');
      return;
    }
    if (cleanedSpecialty.length < 2 || cleanedSpecialty.length > 100) {
      setError('Coach specialty must contain between 2 and 100 non-whitespace characters.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({ fullName: cleanedName, specialty: cleanedSpecialty });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save coach.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {coach ? 'Edit Coach' : 'New Coach'}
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
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Sara Ahmadi"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Specialty
            </label>
            <input
              type="text"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder="Artistic Gymnastics"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15"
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
              disabled={saving}
              className="cursor-pointer rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {saving ? 'Saving…' : coach ? 'Save' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
