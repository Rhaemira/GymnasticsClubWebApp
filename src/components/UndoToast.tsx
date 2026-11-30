import { useCallback, useEffect, useRef, useState } from 'react';

interface PendingDeletion {
  id: string;
  label: string;
  action: () => Promise<void>;
}

const DURATION_SECONDS = 4;

export function useUndoToast() {
  const [active, setActive] = useState<PendingDeletion | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(DURATION_SECONDS);
  const [progress, setProgress] = useState(1);

  const queueRef = useRef<PendingDeletion[]>([]);
  const activeRef = useRef<PendingDeletion | null>(null);
  const isCommittingRef = useRef(false);
  const intervalRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const clearTimers = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const presentNext = useCallback(() => {
    if (activeRef.current || isCommittingRef.current || queueRef.current.length === 0) {
      return;
    }
    const next = queueRef.current.shift()!;
    activeRef.current = next;
    setActive(next);
    setSecondsLeft(DURATION_SECONDS);
    setProgress(1);
    startTimeRef.current = performance.now();

    clearTimers();
    intervalRef.current = window.setInterval(async () => {
      const elapsedSec = (performance.now() - startTimeRef.current) / 1000;
      const remaining = Math.max(0, DURATION_SECONDS - elapsedSec);
      setProgress(remaining / DURATION_SECONDS);
      setSecondsLeft(Math.max(0, Math.ceil(remaining)));

      if (elapsedSec >= DURATION_SECONDS) {
        clearTimers();
        const current = activeRef.current;
        if (!current || current.id !== next.id) return;
        activeRef.current = null;
        isCommittingRef.current = true;
        setActive(null);
        try {
          await current.action();
        } finally {
          isCommittingRef.current = false;
          presentNext();
        }
      }
    }, 50);
  }, [clearTimers]);

  const schedule = useCallback(
    (label: string, action: () => Promise<void>) => {
      queueRef.current.push({
        id: crypto.randomUUID(),
        label,
        action,
      });
      if (!activeRef.current && !isCommittingRef.current) {
        presentNext();
      }
    },
    [presentNext],
  );

  const undo = useCallback(() => {
    if (!activeRef.current) return;
    clearTimers();
    activeRef.current = null;
    setActive(null);
    presentNext();
  }, [clearTimers, presentNext]);

  const cancelAll = useCallback(() => {
    queueRef.current = [];
    clearTimers();
    if (!isCommittingRef.current) {
      activeRef.current = null;
      setActive(null);
    }
  }, [clearTimers]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  return {
    active,
    secondsLeft,
    progress,
    schedule,
    undo,
    cancelAll,
  };
}

interface UndoToastProps {
  label: string;
  secondsLeft: number;
  progress: number;
  onUndo: () => void;
}

export function UndoToast({ label, secondsLeft, progress, onUndo }: UndoToastProps) {
  const radius = 11;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="fixed bottom-24 left-1/2 z-50 w-[min(92vw,400px)] -translate-x-1/2 animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-center gap-3.5 rounded-full border border-slate-900/10 bg-white/90 px-4 py-3 shadow-xl backdrop-blur-xl">
        <div className="relative flex h-7 w-7 shrink-0 items-center justify-center">
          <svg className="h-7 w-7 -rotate-90" viewBox="0 0 28 28">
            <circle
              cx="14"
              cy="14"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="text-slate-900/10"
            />
            <circle
              cx="14"
              cy="14"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="text-slate-800/70 transition-[stroke-dashoffset] duration-75 ease-linear"
            />
          </svg>
          <span className="absolute text-[10px] font-semibold tabular-nums text-slate-700">
            {secondsLeft}
          </span>
        </div>

        <span className="flex-1 truncate text-sm text-slate-900">{label}</span>

        <div className="h-5 w-px bg-slate-900/10" />

        <button
          type="button"
          onClick={onUndo}
          className="cursor-pointer px-1 text-sm font-semibold text-indigo-600 transition-colors hover:text-indigo-700"
        >
          Undo
        </button>
      </div>
    </div>
  );
}
