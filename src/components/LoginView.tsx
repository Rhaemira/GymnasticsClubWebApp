import React, { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { AppBackground } from './AppBackground';

interface LoginViewProps {
  onSignIn: (email: string, password: string) => Promise<boolean>;
  errorMessage: string | null;
}

export function LoginView({ onSignIn, errorMessage }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || isSubmitting) return;
    setIsSubmitting(true);
    const ok = await onSignIn(email.trim(), password);
    setIsSubmitting(false);
    if (ok) {
      setPassword('');
    }
  };

  const fillDemoCredentials = () => {
    setEmail('admin@gymnasticsclub.local');
    setPassword('AdminPassword123!');
  };

  return (
    <AppBackground accent="indigo">
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl border border-white/60 bg-white/80 p-8 shadow-2xl shadow-indigo-950/10 backdrop-blur-xl">
          <div className="mb-7 flex flex-col items-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/12 text-indigo-600">
              <Sparkles className="h-8 w-8" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Gymnastics Club</h1>
            <p className="mt-1.5 text-sm text-slate-500">Sign in to manage your club</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Administrator email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@gymnasticsclub.local"
                className="w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
              />
            </div>

            {errorMessage && (
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-600">
                {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !email.trim() || !password}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Sign In</span>
            </button>
          </form>

          <div className="mt-5 border-t border-slate-200/70 pt-4 text-center">
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="cursor-pointer text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              Fill seeded administrator credentials
            </button>
          </div>
        </div>
      </div>
    </AppBackground>
  );
}
