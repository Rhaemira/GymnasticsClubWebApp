import type { AthleteLevel } from '../types';

const LEVEL_STYLES: Record<AthleteLevel, string> = {
  Beginner: 'bg-emerald-500/15 text-emerald-700',
  Intermediate: 'bg-orange-500/15 text-orange-700',
  Advanced: 'bg-red-500/15 text-red-700',
  Elite: 'bg-purple-500/15 text-purple-700',
};

export function LevelBadge({ level }: { level: AthleteLevel }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${
        LEVEL_STYLES[level] ?? 'bg-slate-500/15 text-slate-700'
      }`}
    >
      {level}
    </span>
  );
}
