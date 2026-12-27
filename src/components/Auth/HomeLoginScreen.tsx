import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Mail,
  ShieldCheck,
  Pause,
  Play,
  Gift,
  GraduationCap,
  Briefcase,
  Crown,
  FileInput,
  Users,
  MailCheck,
  Table2
} from 'lucide-react';
import { OmgLogo } from '../Brand/OmgLogo';
import { LEGAL_CONFIG } from '../../constants/legal';
import { MAX_FREE_FETCHES, isValidEmail, type OtpSession } from '../../security/otpAuth';
import { getKv, setKv } from '../../db/database';
import { ExitIntentModal } from './ExitIntentModal';
import type { AppView } from '../../types';

interface HomeLoginScreenProps {
  onAuthenticated: (session: OtpSession) => void;
  onNavigateLegal: (view: AppView) => void;
}

const WORKFLOW_STEPS = [
  {
    step: 'Step 1',
    title: 'Paste Job URL or JD',
    detail: 'Drop a Microsoft, Apple, Google, or any company role URL / JD — even before applying.',
    tag: 'Pre-Apply',
    icon: FileInput
  },
  {
    step: 'Step 2',
    title: 'Pinpoint Top 3 Employees',
    detail: 'Strict max 3 best-fit referral leads per job (Hiring Manager, Peer, Director) so referrals never clash.',
    tag: 'Max 3 / Role',
    icon: Users
  },
  {
    step: 'Step 3',
    title: 'MX-Verified Email & LinkedIn ID',
    detail: 'Live DNS MX verification checks every corporate mail server alongside 1-click LinkedIn profile lookup.',
    tag: 'Bounce Loop',
    icon: MailCheck
  },
  {
    step: 'Step 4',
    title: 'Export Clean Excel CRM',
    detail: 'Every vetted lead syncs into a clean CRM spreadsheet ready for direct, high-reply outreach.',
    tag: 'CRM Ready',
    icon: Table2
  }
];

export const HomeLoginScreen: React.FC<HomeLoginScreenProps> = ({
  onAuthenticated,
  onNavigateLegal
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [email, setEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [exitShownOnce, setExitShownOnce] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % WORKFLOW_STEPS.length);
    }, 5000);
    return () => window.clearInterval(t);
  }, [playing]);

  useEffect(() => {
    const onLeave = (e: MouseEvent) => {
      if (!exitShownOnce && e.clientY <= 4) {
        setExitShownOnce(true);
        setExitOpen(true);
      }
    };
    document.addEventListener('mouseleave', onLeave);
    return () => document.removeEventListener('mouseleave', onLeave);
  }, [exitShownOnce]);

  const handleInstantLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!isValidEmail(clean)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const used = await getKv<number>(`omg_quota_v2_${clean}`, 0);
      const savedPro = await getKv<string>(`omg_pro_${clean}`, '');
      const session: OtpSession = {
        email: clean,
        verifiedAt: Date.now(),
        plan: savedPro ? 'pro' : 'free',
        freeFetchesUsed: used,
        maxFreeFetches: MAX_FREE_FETCHES,
        licenseKey: savedPro || undefined
      };
      await setKv('omg_otp_session_v2', session);
      onAuthenticated(session);
    } finally {
      setBusy(false);
    }
  };

  const active = WORKFLOW_STEPS[stepIdx];
  const StepIcon = active.icon;

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-[#1e293b] dark:bg-[#0b1120] dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
          <OmgLogo size="sm" showMission />
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setExitOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#0d9488] whitespace-nowrap sm:px-3 sm:text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Gift className="h-3.5 w-3.5 text-[#0d9488]" />
              <span className="hidden sm:inline">Free Guide &amp; Coupon</span>
              <span className="sm:hidden">Free Guide</span>
            </button>
            <a
              href={LEGAL_CONFIG.topmateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-[#0f2a4a] px-3 py-1.5 text-[11px] font-bold text-white whitespace-nowrap hover:bg-[#1a3f6b] sm:px-3.5 sm:text-xs dark:bg-[#0d9488]"
            >
              Get ₹999
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6 lg:py-12 space-y-12">
        <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-[#0f2a4a] shadow-2xs dark:border-slate-700 dark:bg-slate-900 dark:text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0d9488]" />
              2 Free Searches · Use any API Key
            </div>

            <h1 className="text-3xl font-extrabold leading-[1.12] tracking-tight text-[#0f2a4a] sm:text-5xl dark:text-white">
              Stop Applying Blindly.{' '}
              <span className="text-[#0d9488]">Find the Top 3 Employees</span> Who Can Actually Refer You.
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              Applying to Apple, Microsoft, or Google with 50,000+ employees? OMG Agent reads the role, identifies the <strong>exact max 3 best-fit referral leads</strong>, checks their mail servers live (MX), and builds your ready-to-use <strong>CRM</strong>.
            </p>

            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <GraduationCap className="h-3.5 w-3.5 text-[#0d9488]" /> Freshers
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <Briefcase className="h-3.5 w-3.5 text-[#0d9488]" /> Mid-Career
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <Crown className="h-3.5 w-3.5 text-[#0d9488]" /> Senior Leaders
              </span>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <Award className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" />
              <span>
                <strong className="text-[#0f2a4a] dark:text-white">Built by someone in senior leadership for 20 years, an IIT alumnus</strong>, using the exact referral playbook — tried and tested.
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#0f2a4a] shadow-xl dark:border-slate-700">
              <img
                src="./omg-hero-showcase.jpg"
                alt="OMG Agent Top 3 Referral Lead Intelligence preview"
                className="h-auto w-full object-cover"
              />
            </div>
          </div>

          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-900 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  Instant Demo Access
                </span>
                <span className="text-[11px] font-semibold text-slate-500">Free: 2 Fetches</span>
              </div>

              <h2 className="mt-3 text-xl font-extrabold text-[#0f2a4a] dark:text-white">
                Enter Your Email to Start
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                No password or OTP required in Demo Mode — jump straight into the Top-3 referral engine.
              </p>

              <form onSubmit={handleInstantLogin} className="mt-5 space-y-3">
                <div>
                  <label htmlFor="demo-email" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="demo-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@gmail.com"
                      required
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#0f766e] disabled:opacity-60 transition"
                >
                  {busy ? 'Opening...' : 'Continue to Workspace'} <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <ul className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#0d9488]" /> <strong>2 free fetches</strong> — use your own API key to test live</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#0d9488]" /> Setup Guide PDF unlocks immediately inside</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#0d9488]" /> Zero monthly fees — ₹999 lifetime on Topmate</li>
              </ul>
            </div>
          </aside>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[#0f2a4a] dark:text-white">
                How OMG Agent Works (Step-by-Step)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Preview the exact workflow you unlock right after entering your email.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? 'Auto-Playing' : 'Paused'}
            </button>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {WORKFLOW_STEPS.map((s, idx) => (
              <button
                key={s.step}
                type="button"
                onClick={() => setStepIdx(idx)}
                className={`rounded-xl border p-3 text-left transition ${
                  idx === stepIdx
                    ? 'border-[#0d9488] bg-[#0f2a4a] text-white dark:bg-[#0d9488]'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#0d9488] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                }`}
              >
                <div className={`text-[10px] font-bold uppercase ${idx === stepIdx ? 'text-teal-300 dark:text-white' : 'text-[#0d9488]'}`}>
                  {s.step}
                </div>
                <div className="mt-0.5 text-xs font-extrabold">{s.title}</div>
              </button>
            ))}
          </div>

          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-gradient-to-br from-[#0f2a4a] to-[#134e4a] p-6 text-white sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-teal-200">
                <StepIcon className="h-3.5 w-3.5" /> {active.step} · {active.tag}
              </div>
              <h3 className="text-xl font-extrabold sm:text-2xl">{active.title}</h3>
              <p className="max-w-xl text-sm text-slate-200">{active.detail}</p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              {WORKFLOW_STEPS.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Jump to step ${idx + 1}`}
                  onClick={() => setStepIdx(idx)}
                  className={`h-2 rounded-full transition-all ${idx === stepIdx ? 'w-7 bg-teal-300' : 'w-2 bg-white/35'}`}
                />
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-2 px-4 text-xs text-slate-600 sm:flex-row sm:px-6 dark:text-slate-400">
          <span>
            <strong className="text-[#0f2a4a] dark:text-white">OMG Agent © 2026</strong> •{' '}
            <strong className="text-[#0d9488]">Use any API Key</strong>
          </span>
          <div className="flex flex-wrap items-center gap-4 font-medium">
            <button type="button" onClick={() => onNavigateLegal('about')} className="hover:text-[#0d9488]">About</button>
            <button type="button" onClick={() => onNavigateLegal('privacy')} className="hover:text-[#0d9488]">Privacy</button>
            <button type="button" onClick={() => onNavigateLegal('terms')} className="hover:text-[#0d9488]">Terms</button>
            <button type="button" onClick={() => onNavigateLegal('refund')} className="hover:text-[#0d9488]">Refund</button>
          </div>
        </div>
      </footer>

      <ExitIntentModal open={exitOpen} onClose={() => setExitOpen(false)} />
    </div>
  );
};
