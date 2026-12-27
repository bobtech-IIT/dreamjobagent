import React, { useState } from 'react';
import {
  LayoutDashboard,
  Search,
  Linkedin,
  Send,
  Settings,
  Download,
  Menu,
  X,
  Moon,
  Sun,
  LogOut,
  Crown
} from 'lucide-react';
import type { AppView } from '../../types';
import type { OtpSession } from '../../security/otpAuth';
import { OmgLogo } from '../Brand/OmgLogo';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  session: OtpSession;
  darkMode: boolean;
  onToggleDark: () => void;
  onExportXlsx: () => void;
  onOpenPaywall: () => void;
  onSignOut: () => void;
  sentCount: number;
  shortlistCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  session,
  darkMode,
  onToggleDark,
  onExportXlsx,
  onOpenPaywall,
  onSignOut,
  sentCount,
  shortlistCount
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
    { id: 'ingest', label: 'Find Top 3', icon: <Search className="h-3.5 w-3.5" /> },
    { id: 'linkedin', label: 'CRM', icon: <Linkedin className="h-3.5 w-3.5" />, badge: shortlistCount },
    { id: 'sent', label: 'Bounce Loop', icon: <Send className="h-3.5 w-3.5" />, badge: sentCount }
  ];

  const remaining = Math.max(0, session.maxFreeFetches - session.freeFetchesUsed);

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex h-[60px] max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-6">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="shrink-0 text-left"
          aria-label="Go to OMG Agent Dashboard"
        >
          <OmgLogo size="sm" showMission />
        </button>

        {/* Clean Desktop Nav — visible from md (768px) upward so desktop users never hunt in a hamburger menu */}
        <nav
          className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 md:flex dark:border-slate-800 dark:bg-slate-900"
          aria-label="Primary Navigation"
        >
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#0f2a4a] text-white shadow-sm dark:bg-[#0d9488]'
                    : 'text-slate-600 hover:bg-white hover:text-[#0f2a4a] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sleek Right Controls (NO ugly Mode: Demo blob!) */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenPaywall}
            aria-label={session.plan === 'pro' ? 'Lifetime Pro Active' : `${remaining} free fetches remaining. Click to upgrade.`}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
              session.plan === 'pro'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : remaining === 0
                  ? 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                  : 'border-slate-200 bg-slate-50 text-[#0f2a4a] hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-900 dark:text-teal-300'
            }`}
          >
            {session.plan === 'pro' ? (
              <>
                <Crown className="h-3.5 w-3.5 text-emerald-600" />
                <span>Pro</span>
              </>
            ) : (
              <span>{remaining}/{session.maxFreeFetches} Free</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleNav('settings')}
            aria-label="API & Settings"
            title="API & Settings"
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
              activeView === 'settings'
                ? 'border-[#0f2a4a] bg-[#0f2a4a] text-white dark:border-[#0d9488] dark:bg-[#0d9488]'
                : 'border-slate-200 bg-white text-slate-600 hover:border-[#0d9488] hover:text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onExportXlsx}
            aria-label="Export Excel CRM"
            className="hidden items-center gap-1.5 rounded-lg bg-[#0d9488] px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-[#0f766e] transition sm:inline-flex"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Excel</span>
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-900 dark:text-amber-400 dark:hover:text-amber-300"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title={`Sign out (${session.email})`}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-rose-300 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <LogOut className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label="Toggle mobile menu"
            aria-expanded={mobileOpen}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 md:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-3 py-3 md:hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="grid grid-cols-2 gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
                  activeView === item.id
                    ? 'bg-[#0f2a4a] text-white dark:bg-[#0d9488]'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('settings')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <Settings className="h-3.5 w-3.5" /> API Settings
            </button>
            <button
              type="button"
              onClick={() => {
                onExportXlsx();
                setMobileOpen(false);
              }}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-[#0d9488] px-3 py-2 text-xs font-semibold text-white"
            >
              <Download className="h-3.5 w-3.5" /> Excel
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
