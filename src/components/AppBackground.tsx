import React from 'react';

export type FeatureAccent = 'indigo' | 'blue' | 'green' | 'orange' | 'purple';

const GRADIENT_MAP: Record<FeatureAccent, string> = {
  indigo: 'from-indigo-500/20 via-indigo-400/10 to-slate-50',
  blue: 'from-blue-500/20 via-blue-400/10 to-slate-50',
  green: 'from-emerald-500/20 via-emerald-400/10 to-slate-50',
  orange: 'from-orange-500/20 via-orange-400/10 to-slate-50',
  purple: 'from-purple-500/20 via-purple-400/10 to-slate-50',
};

const ORB_PRIMARY_MAP: Record<FeatureAccent, string> = {
  indigo: 'bg-indigo-500/15',
  blue: 'bg-blue-500/15',
  green: 'bg-emerald-500/15',
  orange: 'bg-orange-500/15',
  purple: 'bg-purple-500/15',
};

const ORB_SECONDARY_MAP: Record<FeatureAccent, string> = {
  indigo: 'bg-indigo-400/10',
  blue: 'bg-blue-400/10',
  green: 'bg-emerald-400/10',
  orange: 'bg-orange-400/10',
  purple: 'bg-purple-400/10',
};

interface AppBackgroundProps {
  accent: FeatureAccent;
  children: React.ReactNode;
}

export function AppBackground({ accent, children }: AppBackgroundProps) {
  return (
    <div className={`relative min-h-screen bg-gradient-to-br ${GRADIENT_MAP[accent]} overflow-x-hidden`}>
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -top-32 -left-24 h-96 w-96 rounded-full blur-3xl ${ORB_PRIMARY_MAP[accent]}`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -bottom-32 -right-24 h-80 w-80 rounded-full blur-3xl ${ORB_SECONDARY_MAP[accent]}`}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
