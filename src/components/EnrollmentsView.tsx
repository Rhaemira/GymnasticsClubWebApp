import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, MinusCircle, PlusCircle, RefreshCw } from 'lucide-react';
import { api } from '../api';
import type { Athlete, Enrollment, GymClass } from '../types';

export function EnrollmentsView({ onBack }: { onBack: () => void }) {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [selectedAthleteID, setSelectedAthleteID] = useState('');
  const [selectedClassID, setSelectedClassID] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [enrollmentRows, athleteRows, classRows] = await Promise.all([
        api.getEnrollments(),
        api.getAthletes(),
        api.getClasses(),
      ]);
      setEnrollments(enrollmentRows);
      setAthletes(athleteRows);
      setClasses(classRows);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not load enrollments.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const countForClass = useCallback(
    (classID: string) => enrollments.filter((e) => e.gymClass.id === classID).length,
    [enrollments],
  );

  const selectedClassIsFull = useMemo(() => {
    const gymClass = classes.find((c) => c.id === selectedClassID);
    if (!gymClass) return false;
    return countForClass(gymClass.id) >= gymClass.capacity;
  }, [classes, countForClass, selectedClassID]);

  const handleEnroll = async () => {
    if (!selectedAthleteID || !selectedClassID || isSubmitting || selectedClassIsFull) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await api.createEnrollment({
        athlete_id: selectedAthleteID,
        class_id: selectedClassID,
      });
      setSelectedAthleteID('');
      await load();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create enrollment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemove = async (enrollment: Enrollment) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await api.deleteEnrollment(enrollment.id);
      setEnrollments((prev) => prev.filter((e) => e.id !== enrollment.id));
      await load();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to remove enrollment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 pb-28 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/80 px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-900/5 transition hover:bg-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Classes</span>
        </button>
        <h1 className="text-lg font-bold text-slate-900">Enrollments</h1>
        <button
          type="button"
          onClick={() => void load()}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white/80 text-slate-600 shadow-sm ring-1 ring-slate-900/5 transition hover:bg-white"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {errorMessage && (
        <div className="mb-5 flex items-center justify-between rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{errorMessage}</span>
          <button type="button" onClick={() => setErrorMessage(null)} className="cursor-pointer font-semibold">
            OK
          </button>
        </div>
      )}

      {isLoading && classes.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading enrollments…</div>
      ) : (
        <div className="space-y-6">
          {/* New Enrollment */}
          <section className="rounded-3xl bg-white/85 p-6 shadow-sm ring-1 ring-slate-900/5 backdrop-blur">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
              New enrollment
            </h2>
            {athletes.length === 0 || classes.length === 0 ? (
              <p className="text-sm text-slate-500">
                Add at least one athlete and one class before creating an enrollment.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Athlete
                    </label>
                    <select
                      value={selectedAthleteID}
                      onChange={(e) => setSelectedAthleteID(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15"
                    >
                      <option value="">Choose an athlete</option>
                      {athletes.map((athlete) => (
                        <option key={athlete.id} value={athlete.id}>
                          {athlete.fullName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Class
                    </label>
                    <select
                      value={selectedClassID}
                      onChange={(e) => setSelectedClassID(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15"
                    >
                      <option value="">Choose a class</option>
                      {classes.map((gymClass) => {
                        const placesLeft = Math.max(gymClass.capacity - countForClass(gymClass.id), 0);
                        return (
                          <option key={gymClass.id} value={gymClass.id}>
                            {gymClass.name} · {placesLeft} places left
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {selectedClassIsFull && (
                  <p className="text-xs font-medium text-orange-600">
                    This class is full. Choose another class or remove an existing enrollment.
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => void handleEnroll()}
                  disabled={
                    isSubmitting || !selectedAthleteID || !selectedClassID || selectedClassIsFull
                  }
                  className="flex cursor-pointer items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Enroll athlete</span>
                </button>
              </div>
            )}
          </section>

          {/* Class Capacity */}
          <section className="rounded-3xl bg-white/85 p-6 shadow-sm ring-1 ring-slate-900/5 backdrop-blur">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Class capacity
            </h2>
            <div className="space-y-4">
              {classes.map((gymClass) => {
                const enrolled = countForClass(gymClass.id);
                const pct =
                  gymClass.capacity > 0
                    ? Math.min(100, Math.round((enrolled / gymClass.capacity) * 100))
                    : 0;
                const isFull = enrolled >= gymClass.capacity;
                return (
                  <div key={gymClass.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-800">{gymClass.name}</span>
                      <span className="text-xs font-semibold tabular-nums text-slate-500">
                        {enrolled} / {gymClass.capacity}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                      <div
                        className={`h-full rounded-full ${isFull ? 'bg-red-500' : 'bg-orange-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Current Enrollments */}
          <section className="rounded-3xl bg-white/85 p-6 shadow-sm ring-1 ring-slate-900/5 backdrop-blur">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Current enrollments
            </h2>
            {enrollments.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500">No enrollments</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {enrollments.map((enrollment) => (
                  <div key={enrollment.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {enrollment.athlete.fullName}
                      </p>
                      <p className="text-xs text-slate-500">{enrollment.gymClass.name}</p>
                    </div>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleRemove(enrollment)}
                      title="Remove enrollment"
                      className="cursor-pointer rounded-xl p-2 text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      <MinusCircle className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
