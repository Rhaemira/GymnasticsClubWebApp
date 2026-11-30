import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Calendar, Pencil, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { api } from '../api';
import type { Athlete, AthleteLevel } from '../types';
import { LevelBadge } from './LevelBadge';

const LEVELS: AthleteLevel[] = ['Beginner', 'Intermediate', 'Advanced', 'Elite'];

interface AthletesViewProps {
  scheduleDelete: (label: string, action: () => Promise<void>) => void;
}

export function AthletesView({ scheduleDelete }: AthletesViewProps) {
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [detailAthlete, setDetailAthlete] = useState<Athlete | null>(null);
  const [editingAthlete, setEditingAthlete] = useState<Athlete | null>(null);
  const [showingAddModal, setShowingAddModal] = useState(false);

  const loadAthletes = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const list = await api.getAthletes();
      setAthletes(list);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load athletes.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAthletes();
  }, [loadAthletes]);

  const filteredAthletes = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return athletes.filter((a) => !q || a.fullName.toLowerCase().includes(q));
  }, [athletes, searchText]);

  const handleDelete = (athlete: Athlete) => {
    scheduleDelete(`Delete ${athlete.fullName}?`, async () => {
      try {
        await api.deleteAthlete(athlete.id);
        setAthletes((prev) => prev.filter((a) => a.id !== athlete.id));
        if (detailAthlete?.id === athlete.id) setDetailAthlete(null);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Could not delete athlete.');
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-28 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/25">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Athletes</h1>
            <p className="text-sm text-slate-500">{filteredAthletes.length} registered athletes</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowingAddModal(true)}
          className="flex cursor-pointer items-center gap-1.5 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          <span>Add Athlete</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative mb-5">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-blue-500" />
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search athletes…"
          className="w-full rounded-2xl border border-white/80 bg-white/75 py-3 pr-4 pl-11 text-sm text-slate-900 shadow-sm backdrop-blur-xl outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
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

      {isLoading && athletes.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading athletes…</div>
      ) : filteredAthletes.length === 0 ? (
        <div className="rounded-3xl bg-white/80 p-12 text-center shadow-sm ring-1 ring-slate-900/5 backdrop-blur">
          <p className="text-base font-semibold text-slate-800">No Athletes</p>
          <p className="mt-1 text-sm text-slate-500">
            {searchText ? 'Try a different search.' : 'Add your first athlete.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAthletes.map((athlete) => (
            <div
              key={athlete.id}
              onClick={() => setDetailAthlete(athlete)}
              className="group flex cursor-pointer items-center justify-between rounded-2xl bg-white/80 p-4 shadow-sm ring-1 ring-white/80 backdrop-blur-xl transition hover:bg-white hover:shadow-md"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-500/12 text-blue-600">
                  <Activity className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-900">{athlete.fullName}</p>
                  <p className="text-xs text-slate-500">Age {athlete.age}</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <LevelBadge level={athlete.level} />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingAthlete(athlete);
                  }}
                  title="Edit athlete"
                  className="cursor-pointer rounded-xl p-2 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(athlete);
                  }}
                  title="Delete athlete"
                  className="cursor-pointer rounded-xl p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {detailAthlete && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDetailAthlete(null)}
                className="cursor-pointer rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-col items-center py-4 text-center">
              <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-blue-500/15 text-blue-600">
                <Activity className="h-10 w-10" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">{detailAthlete.fullName}</h2>
              <div className="mt-2">
                <LevelBadge level={detailAthlete.level} />
              </div>
            </div>
            <div className="mt-4 divide-y divide-slate-100 rounded-2xl bg-slate-50 p-4">
              <div className="flex items-center justify-between py-2.5 text-sm">
                <span className="flex items-center gap-2 text-slate-500">
                  <Calendar className="h-4 w-4 text-blue-500" />
                  Age
                </span>
                <span className="font-semibold text-slate-900">{detailAthlete.age}</span>
              </div>
              <div className="flex items-center justify-between py-2.5 text-sm">
                <span className="flex items-center gap-2 text-slate-500">
                  <Star className="h-4 w-4 text-orange-500" />
                  Level
                </span>
                <span className="font-semibold text-slate-900">{detailAthlete.level}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {(showingAddModal || editingAthlete) && (
        <AthleteFormModal
          athlete={editingAthlete}
          onClose={() => {
            setShowingAddModal(false);
            setEditingAthlete(null);
          }}
          onSave={async (payload) => {
            if (editingAthlete) {
              const updated = await api.updateAthlete(editingAthlete.id, payload);
              setAthletes((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
            } else {
              const created = await api.createAthlete(payload);
              setAthletes((prev) => [...prev, created]);
            }
            setShowingAddModal(false);
            setEditingAthlete(null);
          }}
        />
      )}
    </div>
  );
}

function AthleteFormModal({
  athlete,
  onClose,
  onSave,
}: {
  athlete: Athlete | null;
  onClose: () => void;
  onSave: (payload: { fullName: string; age: number; level: AthleteLevel }) => Promise<void>;
}) {
  const [fullName, setFullName] = useState(athlete?.fullName ?? '');
  const [age, setAge] = useState(String(athlete?.age ?? 14));
  const [level, setLevel] = useState<AthleteLevel>(athlete?.level ?? 'Beginner');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = fullName.trim();
    const parsedAge = Number.parseInt(age, 10);
    if (cleaned.length < 2 || cleaned.length > 100) {
      setError('Athlete name must contain between 2 and 100 non-whitespace characters.');
      return;
    }
    if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120) {
      setError('Athlete age must be between 1 and 120.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({ fullName: cleaned, age: parsedAge, level });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save athlete.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {athlete ? 'Edit Athlete' : 'New Athlete'}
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
              placeholder="Taylor Gymnast"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Age
              </label>
              <input
                type="number"
                min={1}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as AthleteLevel)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
              >
                {LEVELS.map((lv) => (
                  <option key={lv} value={lv}>
                    {lv}
                  </option>
                ))}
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
              disabled={saving}
              className="cursor-pointer rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving…' : athlete ? 'Save' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
