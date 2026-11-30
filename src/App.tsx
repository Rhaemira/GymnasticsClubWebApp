import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Calendar, CheckCircle2, LayoutGrid, Users } from 'lucide-react';
import { ApiError, api, getStoredToken, registerUnauthorizedHandler, setStoredToken } from './api';
import type { AdminUser, AppTab, SubView } from './types';
import { AppBackground, type FeatureAccent } from './components/AppBackground';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { AthletesView } from './components/AthletesView';
import { CoachesView } from './components/CoachesView';
import { ClassesView } from './components/ClassesView';
import { AttendanceView } from './components/AttendanceView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';
import { EnrollmentsView } from './components/EnrollmentsView';
import { UndoToast, useUndoToast } from './components/UndoToast';

const TAB_CONFIG: Array<{
  id: AppTab;
  label: string;
  accent: FeatureAccent;
  activeText: string;
  activeBg: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    accent: 'indigo',
    activeText: 'text-indigo-600',
    activeBg: 'bg-indigo-500/12',
    icon: LayoutGrid,
  },
  {
    id: 'athletes',
    label: 'Athletes',
    accent: 'blue',
    activeText: 'text-blue-600',
    activeBg: 'bg-blue-500/12',
    icon: Activity,
  },
  {
    id: 'coaches',
    label: 'Coaches',
    accent: 'green',
    activeText: 'text-emerald-600',
    activeBg: 'bg-emerald-500/12',
    icon: Users,
  },
  {
    id: 'classes',
    label: 'Classes',
    accent: 'orange',
    activeText: 'text-orange-600',
    activeBg: 'bg-orange-500/12',
    icon: Calendar,
  },
  {
    id: 'attendance',
    label: 'Attendance',
    accent: 'purple',
    activeText: 'text-purple-600',
    activeBg: 'bg-purple-500/12',
    icon: CheckCircle2,
  },
];

export default function App() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<AppTab>('dashboard');
  const [subView, setSubView] = useState<SubView>('none');
  const undoToast = useUndoToast();

  const handleSessionExpired = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    undoToast.cancelAll();
    setAuthError('Your administrator session expired. Please sign in again.');
  }, [undoToast]);

  useEffect(() => {
    registerUnauthorizedHandler(handleSessionExpired);
  }, [handleSessionExpired]);

  useEffect(() => {
    let active = true;
    async function restore() {
      const token = getStoredToken();
      if (!token) {
        if (active) setIsRestoring(false);
        return;
      }
      try {
        const me = await api.me();
        if (active) {
          setUser(me);
          setAuthError(null);
        }
      } catch (err) {
        if (active) {
          if (err instanceof ApiError && err.status === 401) {
            setStoredToken(null);
            setUser(null);
          } else {
            setAuthError(err instanceof Error ? err.message : 'Unable to verify session.');
          }
        }
      } finally {
        if (active) setIsRestoring(false);
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, []);

  const signIn = async (email: string, password: string): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await api.login(email, password);
      setStoredToken(res.token);
      setUser(res.user);
      setSelectedTab('dashboard');
      setSubView('none');
      return true;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
      return false;
    }
  };

  const signOut = async () => {
    undoToast.cancelAll();
    try {
      await api.logout();
    } catch {
      // Clear local session even if logout request fails
    } finally {
      setStoredToken(null);
      setUser(null);
      setSubView('none');
    }
  };

  if (isRestoring) {
    return (
      <AppBackground accent="indigo">
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-slate-600">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
          <p className="text-sm font-medium">Restoring your session…</p>
        </div>
      </AppBackground>
    );
  }

  if (!user) {
    return <LoginView onSignIn={signIn} errorMessage={authError} />;
  }

  const activeConfig = TAB_CONFIG.find((t) => t.id === selectedTab) ?? TAB_CONFIG[0];

  const renderMainContent = () => {
    if (selectedTab === 'dashboard') {
      if (subView === 'analytics') {
        return <AnalyticsView onBack={() => setSubView('none')} />;
      }
      if (subView === 'settings') {
        return <SettingsView user={user} onBack={() => setSubView('none')} onSignOut={signOut} />;
      }
      return (
        <DashboardView
          onOpenAnalytics={() => setSubView('analytics')}
          onOpenSettings={() => setSubView('settings')}
        />
      );
    }
    if (selectedTab === 'athletes') {
      return <AthletesView scheduleDelete={undoToast.schedule} />;
    }
    if (selectedTab === 'coaches') {
      return <CoachesView scheduleDelete={undoToast.schedule} />;
    }
    if (selectedTab === 'classes') {
      if (subView === 'enrollments') {
        return <EnrollmentsView onBack={() => setSubView('none')} />;
      }
      return (
        <ClassesView
          scheduleDelete={undoToast.schedule}
          onOpenEnrollments={() => setSubView('enrollments')}
        />
      );
    }
    return <AttendanceView scheduleDelete={undoToast.schedule} />;
  };

  return (
    <AppBackground accent={activeConfig.accent}>
      <main className="min-h-screen">{renderMainContent()}</main>

      {undoToast.active && (
        <UndoToast
          label={undoToast.active.label}
          secondsLeft={undoToast.secondsLeft}
          progress={undoToast.progress}
          onUndo={undoToast.undo}
        />
      )}

      {/* Floating Glass Tab Bar matching RootView.swift */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-4 left-1/2 z-30 w-[min(96vw,640px)] -translate-x-1/2 rounded-full border border-white/80 bg-white/85 px-2 py-1.5 shadow-xl shadow-slate-900/10 backdrop-blur-xl"
      >
        <div className="grid grid-cols-5 gap-1">
          {TAB_CONFIG.map((tab) => {
            const Icon = tab.icon;
            const isActive = selectedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSelectedTab(tab.id);
                  setSubView('none');
                }}
                className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[11px] font-semibold transition ${
                  isActive
                    ? `${tab.activeBg} ${tab.activeText}`
                    : 'text-slate-500 hover:bg-slate-900/5 hover:text-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </AppBackground>
  );
}
