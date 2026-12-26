import React, { useState } from 'react';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  Sparkles,
  ShieldCheck,
  KeyRound,
  FileSpreadsheet
} from 'lucide-react';
import type { AppView } from '../../types';
import { OmgLogo } from '../Brand/OmgLogo';
import { DemoWalkthroughPlayer } from './DemoWalkthroughPlayer';
import { Footer } from '../Layout/Footer';
import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  registerLocalAccount,
  signInLocalAccount,
  type AuthSession
} from '../../security/localAuth';

interface LoginScreenProps {
  onAuthenticated: (session: AuthSession) => void;
  onNavigateLegal: (view: AppView) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onAuthenticated,
  onNavigateLegal
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res =
        mode === 'signin'
          ? await signInLocalAccount(email, password)
          : await registerLocalAccount(email, password, displayName);
      if (!res.ok || !res.session) {
        setError(res.error || 'Authentication failed.');
        return;
      }
      onAuthenticated(res.session);
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setBusy(true);
    try {
      setEmail(DEMO_EMAIL);
      setPassword(DEMO_PASSWORD);
      const res = await signInLocalAccount(DEMO_EMAIL, DEMO_PASSWORD);
      if (res.ok && res.session) onAuthenticated(res.session);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-[#1e293b] dark:bg-[#0b1120] dark:text-slate-100">
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 items-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* LEFT: Permanent Brand Logo + Animated Screen-Recording Demo Walkthrough */}
          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <OmgLogo size="lg" showMission />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[11px] font-bold text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0d9488]" />
                ₹999/- One-Time · BYOK AI
              </span>
            </div>

            <p className="max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Automate referral outreach, resolve corporate email patterns with a 3-attempt bounce waterfall, and manage Nifty 500 + Global MNC targets in a standardized 14-column Excel CRM — directly in your browser.
            </p>

            {/* Looping Product Walkthrough Screen Recording Player */}
            <DemoWalkthroughPlayer />

            {/* Trust Strip */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-[#0d9488]" /> Free Gemini / Groq / OpenRouter BYOK
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#0d9488]" /> Bi-Directional .xlsx Sync
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0d9488]" /> Zero Server Key Storage
              </span>
            </div>
          </div>

          {/* RIGHT: Email ID + Password Login Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-5">
                <h1 className="text-xl font-extrabold text-[#0f2a4a] dark:text-white">
                  {mode === 'signin' ? 'Sign in to OMG Agent' : 'Create Local Account'}
                </h1>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {mode === 'signin'
                    ? 'Credentials are verified locally inside your browser using salted SHA-256.'
                    : 'Your account lives strictly on this device — zero cloud tracking.'}
                </p>
              </div>

              {/* Mode Switcher */}
              <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-950">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                  }}
                  className={`rounded-lg py-2 text-xs font-bold transition ${
                    mode === 'signin'
                      ? 'bg-[#0f2a4a] text-white shadow-xs dark:bg-[#0d9488]'
                      : 'text-slate-600 hover:text-[#0f2a4a] dark:text-slate-400'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                  }}
                  className={`rounded-lg py-2 text-xs font-bold transition ${
                    mode === 'signup'
                      ? 'bg-[#0f2a4a] text-white shadow-xs dark:bg-[#0d9488]'
                      : 'text-slate-600 hover:text-[#0f2a4a] dark:text-slate-400'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="login-name" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Full Name
                    </label>
                    <input
                      id="login-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="login-email" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Email ID
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="login-password"
                      type={showPwd ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password (min 6 chars)"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((s) => !s)}
                      aria-label={showPwd ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    >
                      {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f2a4a] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#1a3f6b] disabled:opacity-60 dark:bg-[#0d9488] dark:hover:bg-[#0f766e]"
                >
                  {mode === 'signin' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                  {busy ? 'Authenticating...' : mode === 'signin' ? 'Sign In' : 'Create Account & Launch'}
                </button>
              </form>

              <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-slate-400">
                <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                <span>OR EVALUATE INSTANTLY</span>
                <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              </div>

              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#0d9488] bg-teal-50 px-4 py-2.5 text-xs font-extrabold text-[#0f2a4a] hover:bg-teal-100 disabled:opacity-60 dark:bg-teal-950/40 dark:text-teal-200 dark:hover:bg-teal-950/70"
              >
                <Sparkles className="h-4 w-4 text-[#0d9488]" />
                1-Click Instant Demo Login
              </button>

              <p className="mt-3 text-center font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
                Demo: {DEMO_EMAIL} / {DEMO_PASSWORD}
              </p>

              <p className="mt-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
                Software access only (BYOK AI — no credits included).{' '}
                <button
                  type="button"
                  onClick={() => onNavigateLegal('checkout')}
                  className="font-bold text-[#0d9488] underline underline-offset-2"
                >
                  View ₹999/- Terms
                </button>
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer
        onNavigate={onNavigateLegal}
        onOpenQuickStart={() => onNavigateLegal('about')}
      />
    </div>
  );
};
