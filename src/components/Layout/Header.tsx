import React, { useState } from 'react';
import {
  Zap,
  LayoutDashboard,
  Sparkles,
  Linkedin,
  Send,
  KeyRound,
  Download,
  Menu,
  X,
  Moon,
  Sun,
  ShieldCheck
} from 'lucide-react';
import type { AppView, BYOKConfig } from '../../types';
import { getActiveModelDisplayLabel } from '../../ai/catalog';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  byok: BYOKConfig;
  darkMode: boolean;
  onToggleDark: () => void;
  onExportXlsx: () => void;
  sentCount: number;
  shortlistCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  byok,
  darkMode,
  onToggleDark,
  onExportXlsx,
  sentCount,
  shortlistCount
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'dashboard', label: 'Command Center', icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
    { id: 'ingest', label: 'Ingest & Run', icon: <Sparkles className="h-3.5 w-3.5" /> },
    {
      id: 'linkedin',
      label: 'LinkedIn CRM',
      icon: <Linkedin className="h-3.5 w-3.5" />,
      badge: shortlistCount
    },
    {
      id: 'sent',
      label: 'Sent & Logs',
      icon: <Send className="h-3.5 w-3.5" />,
      badge: sentCount
    },
    { id: 'settings', label: 'BYOK & Rules', icon: <KeyRound className="h-3.5 w-3.5" /> }
  ];

  const pillInfo = getActiveModelDisplayLabel(byok);

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex h-[60px] max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="flex shrink-0 items-center gap-2.5 text-left"
          aria-label="Go to OMG Agent Command Center"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f2a4a] text-white shadow-sm dark:bg-[#0d9488]">
            <Zap className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-extrabold tracking-tight text-[#0f2a4a] sm:text-base dark:text-white">
                OMG Agent
              </span>
              <span className="hidden items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-800 border border-teal-200 sm:inline-flex dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                BYOK
              </span>
            </div>
            <p className="hidden truncate text-[10px] font-medium text-slate-500 xl:block dark:text-slate-400">
              Dream Job Agent · Local-First Workflow Engine
            </p>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav
          className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 lg:flex dark:border-slate-800 dark:bg-slate-900"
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
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => handleNav('settings')}
            aria-label={`Active AI Status: ${pillInfo.label}. Click to configure BYOK AI.`}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition sm:text-xs ${
              pillInfo.tone === 'live'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                : pillInfo.tone === 'local'
                  ? 'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                  : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
            }`}
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                pillInfo.tone === 'live'
                  ? 'bg-emerald-600'
                  : pillInfo.tone === 'local'
                    ? 'bg-sky-600'
                    : 'bg-amber-500'
              }`}
              aria-hidden="true"
            />
            <span className="max-w-[125px] truncate sm:max-w-[200px]">{pillInfo.label}</span>
          </button>

          <button
            type="button"
            onClick={onExportXlsx}
            aria-label="Export 14-column Excel spreadsheet"
            className="hidden items-center gap-1.5 rounded-lg bg-[#0d9488] px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-[#0f766e] transition sm:inline-flex"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export .xlsx</span>
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle mobile navigation menu"
            aria-expanded={mobileOpen}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 lg:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-3 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="grid grid-cols-2 gap-1.5">
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
                    active
                      ? 'bg-[#0f2a4a] text-white dark:bg-[#0d9488]'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                onExportXlsx();
                setMobileOpen(false);
              }}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-[#0d9488] px-3 py-2 text-xs font-semibold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export .xlsx</span>
            </button>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-2 border-t border-slate-200 pt-2 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:text-slate-300">
            <button type="button" onClick={() => handleNav('checkout')} className="hover:text-[#0d9488]">
              ₹999/- License Gate
            </button>
            <button type="button" onClick={() => handleNav('about')} className="hover:text-[#0d9488]">
              About
            </button>
            <button type="button" onClick={() => handleNav('privacy')} className="hover:text-[#0d9488]">
              Privacy
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
