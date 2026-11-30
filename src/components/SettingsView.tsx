import { useState } from 'react';
import { ArrowLeft, LogOut } from 'lucide-react';
import type { AdminUser } from '../types';

interface SettingsViewProps {
  user: AdminUser | null;
  onBack: () => void;
  onSignOut: () => Promise<void>;
}

export function SettingsView({ user, onBack, onSignOut }: SettingsViewProps) {
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);

  return (
    <div className="mx-auto max-w-2xl px-4 pt-6 pb-28 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/80 px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-900/5 transition hover:bg-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Dashboard</span>
        </button>
        <h1 className="text-lg font-bold text-slate-900">Settings</h1>
        <div className="w-24" />
      </div>

      <div className="space-y-6">
        <section className="overflow-hidden rounded-3xl bg-white/85 shadow-sm ring-1 ring-slate-900/5 backdrop-blur">
          <div className="border-b border-slate-100 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Account
          </div>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 text-sm">
            <span className="text-slate-600">Signed in as</span>
            <span className="font-semibold text-slate-900">{user?.email ?? 'Administrator'}</span>
          </div>
          <div className="px-5 py-3.5">
            <button
              type="button"
              onClick={() => setConfirmingSignOut(true)}
              className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-red-600 hover:text-red-700"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </section>

        <section className="overflow-hidden rounded-3xl bg-white/85 shadow-sm ring-1 ring-slate-900/5 backdrop-blur">
          <div className="border-b border-slate-100 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Connection
          </div>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 text-sm">
            <span className="text-slate-600">API endpoint</span>
            <span className="font-mono text-xs text-slate-700">/api</span>
          </div>
          <p className="px-5 py-3.5 text-xs text-slate-500">
            Authenticated via revocable SHA-256 bearer sessions served by the integrated Express API.
          </p>
        </section>

        <section className="overflow-hidden rounded-3xl bg-white/85 shadow-sm ring-1 ring-slate-900/5 backdrop-blur">
          <div className="border-b border-slate-100 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            About
          </div>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 text-sm">
            <span className="text-slate-600">Application</span>
            <span className="font-medium text-slate-900">Gymnastics Club</span>
          </div>
          <div className="flex items-center justify-between px-5 py-4 text-sm">
            <span className="text-slate-600">Authentication</span>
            <span className="font-medium text-slate-900">Administrator session</span>
          </div>
        </section>
      </div>

      {confirmingSignOut && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">Sign out of Gymnastics Club?</h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Your current session token will be revoked immediately.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmingSignOut(false)}
                className="cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingSignOut(false);
                  void onSignOut();
                }}
                className="cursor-pointer rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
