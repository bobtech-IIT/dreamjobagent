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
  Table2,
  ChevronDown,
  Lock,
  Clock,
  Globe,
  XCircle,
  Check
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
    detail: 'Extract company, role title, and Job ID from LinkedIn, Naukri, Instahyre, Wellfound, Apple, Microsoft, Greenhouse, or Lever.',
    tag: 'Pre-Apply',
    icon: FileInput
  },
  {
    step: 'Step 2',
    title: 'Pick Top 3 Referees',
    detail: 'Select 1 Hiring Manager, 1 Functional Peer, and 1 Director per role so referral requests never collide.',
    tag: 'Max 3 / Role',
    icon: Users
  },
  {
    step: 'Step 3',
    title: 'Verify Email & LinkedIn',
    detail: 'Check corporate mail servers via live DNS MX and verify each person on LinkedIn before sending.',
    tag: 'Bounce Loop',
    icon: MailCheck
  },
  {
    step: 'Step 4',
    title: 'Export Excel CRM',
    detail: 'Save confirmed contacts into a 14-column Excel workbook with Recruiter Q&A replies and 48-hr follow-ups.',
    tag: 'CRM',
    icon: Table2
  }
];

const SUPPORTED_BOARDS = [
  'LinkedIn',
  'Naukri',
  'Instahyre',
  'Wellfound',
  'Indeed',
  'Glassdoor',
  'Hirist',
  'Cutshort',
  'Foundit',
  'Workday',
  'Lever',
  'Apple & MNC Careers'
];

const COMPARISON_ROWS = [
  {
    feature: 'Price',
    omg: '₹999 one-time lifetime',
    others: '₹1,999/mo – ₹9,999/yr'
  },
  {
    feature: 'Daily Search Limit',
    omg: 'Unlimited with Pro key',
    others: 'Capped at 4–8 jobs/day'
  },
  {
    feature: 'Account Safety',
    omg: 'Zero OAuth · 100% Local',
    others: 'Cloud Gmail & LinkedIn OAuth'
  },
  {
    feature: 'AI Credits & Keys',
    omg: 'Use any free API key (₹0)',
    others: 'Locked behind recurring tiers'
  },
  {
    feature: 'Bounce Protection',
    omg: 'DNS MX + 3-Try Bounce Loop',
    others: 'Single-pattern email guess'
  },
  {
    feature: 'CRM Ownership',
    omg: '14-column Excel on your device',
    others: 'Locked in vendor dashboard'
  }
];

const AEO_FAQS = [
  {
    q: 'How many employees should I ask for a referral per job?',
    a: 'Ask at most 3 people per role: 1 Hiring Manager, 1 Functional Peer, and 1 adjacent Director. Contacting more than 3 employees risks duplicate referral entries for the same requisition.'
  },
  {
    q: 'Does OMG Agent charge a monthly subscription?',
    a: 'No. OMG Agent is a ₹999 one-time lifetime license for v1.x. Every new email starts with 2 free searches so you can test the workflow first.'
  },
  {
    q: 'Are AI credits included in the ₹999 fee?',
    a: 'No. OMG Agent is Bring Your Own Key (BYOK). Connect free-tier API keys from Google AI Studio (Gemini), Groq, OpenRouter, or local Ollama directly in your browser.'
  },
  {
    q: 'Is my LinkedIn or Gmail account safe?',
    a: 'Yes. OMG Agent never requests Gmail OAuth, never scrapes LinkedIn, and never sends automated spam. Every profile opens in an official tab, and you approve every message.'
  },
  {
    q: 'Where are my contacts and API keys stored?',
    a: 'All CRM data and AES-GCM encrypted API keys stay in your browser IndexedDB. No backend server stores your contacts, CVs, or keys.'
  }
];

export const HomeLoginScreen: React.FC<HomeLoginScreenProps> = ({
  onAuthenticated,
  onNavigateLegal
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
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
      setErrorMsg('Enter a valid email address (for example, name@gmail.com).');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const usageKey = `fetch_usage_${clean}`;
      const used = await getKv<number>(usageKey, 0);
      const session: OtpSession = {
        email: clean,
        verifiedAt: Date.now(),
        plan: 'free',
        freeFetchesUsed: used,
        maxFreeFetches: MAX_FREE_FETCHES
      };
      await setKv('auth_session', session);
      onAuthenticated(session);
    } finally {
      setBusy(false);
    }
  };

  const activeStep = WORKFLOW_STEPS[stepIdx];
  const ActiveIcon = activeStep.icon;

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF9F5]/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <OmgLogo size="md" />
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setExitOpen(true)}
              className="hidden items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-800 hover:border-[#0d9488] hover:text-[#0d9488] sm:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Gift className="h-3.5 w-3.5 text-[#0d9488]" aria-hidden="true" />
              Free Prompt Guide
            </button>
            <a
              href={LEGAL_CONFIG.topmateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#0d9488] transition-colors dark:bg-[#0d9488] dark:hover:bg-teal-600"
            >
              Get Lifetime — ₹999
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 lg:py-12">
        {/* Asymmetric Hero + Signature Teal Pipeline Card */}
        <section className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Left Column: Pain Point + Instant Access */}
          <div className="flex flex-col justify-between space-y-6 lg:col-span-6">
            <div className="space-y-4">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-[11px] font-bold text-[#0B5E68] dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                2 Free Searches · Use Any API Key · Zero OAuth Risk
              </div>

              <h1 className="text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
                <span className="block text-[#0B5E68] dark:text-teal-400">Skip the ATS queue.</span>
                <span className="block text-[#111827] dark:text-white">
                  Reach 3 real decision-makers before you apply.
                </span>
              </h1>

              <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                Cold job applications take 6 hours a day and average 2% replies. Paste any job URL
                or JD—OMG Agent maps 1 Hiring Manager, 1 Functional Peer, and 1 Director, checks
                corporate DNS MX records, and exports your 14-column Excel CRM in 15 minutes.
              </p>

              {/* Audience Pills */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 dark:border-slate-800 dark:bg-slate-900">
                  <GraduationCap className="h-3.5 w-3.5 text-[#0d9488]" aria-hidden="true" />
                  Freshers
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 dark:border-slate-800 dark:bg-slate-900">
                  <Briefcase className="h-3.5 w-3.5 text-[#0d9488]" aria-hidden="true" />
                  Mid-Career
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 dark:border-slate-800 dark:bg-slate-900">
                  <Crown className="h-3.5 w-3.5 text-[#0d9488]" aria-hidden="true" />
                  Senior Leaders
                </span>
              </div>
            </div>

            {/* Instant Email Login Box (In-Fold) */}
            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-lg shadow-stone-900/5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#111827] dark:text-white">
                  Start 2 Free Searches
                </h2>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-extrabold text-[#0B5E68] dark:bg-teal-950/60 dark:text-teal-300">
                  No Password Needed
                </span>
              </div>
              <form onSubmit={handleInstantLogin} className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                <div className="relative flex-1">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email (e.g. name@gmail.com)"
                    aria-label="Email address"
                    className="w-full rounded-full border border-stone-300 bg-[#FAF9F5] py-3 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-[#0d9488] focus:bg-white focus:ring-2 focus:ring-[#0d9488]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#2DD4BF] px-5 py-3 text-sm font-extrabold text-[#082F35] shadow-sm hover:bg-[#14B8A6] hover:text-white transition-colors disabled:opacity-60"
                >
                  {busy ? 'Opening...' : 'Open Workspace'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
              {errorMsg && (
                <p className="mt-2 text-xs font-semibold text-rose-700 dark:text-rose-400">
                  {errorMsg}
                </p>
              )}
              <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                Includes 2 free Top-3 referral searches + gated 2-page Setup Guide PDF. Upgrade to ₹999 lifetime only if it works for you.
              </p>
            </div>
          </div>

          {/* Right Column: Signature Deep-Teal Gradient Live Pipeline Card */}
          <div className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-[#083D44] via-[#0B5E68] to-[#0D9488] p-6 text-white shadow-xl lg:col-span-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-teal-200">
                  <span className="h-2 w-2 rounded-full bg-[#48F0C8]" aria-hidden="true" />
                  Collision-Free Top-3 Pipeline
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-teal-100">
                  Local Browser Sandbox
                </span>
              </div>

              {/* 3 Realistic Role Cards */}
              <div className="space-y-2.5">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-white">
                      #1 · Hiring Manager (96% Fit)
                    </span>
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-teal-100">
                      DNS MX Verified
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-teal-100/90">
                    Head / VP owning requisition headcount · Official LinkedIn search + corporate email pattern
                  </p>
                </div>

                <div className="rounded-2xl border border-[#48F0C8]/50 bg-[#2DD4BF] p-3.5 text-[#062E34] shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold">
                      #2 · Functional Peer (92% Fit)
                    </span>
                    <span className="rounded-full bg-[#062E34]/15 px-2 py-0.5 text-[10px] font-extrabold">
                      Fastest Referral Reply
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-[#062E34]/90">
                    Same-team senior peer · Ready-to-send 40-word referral note + 48-hr follow-up
                  </p>
                </div>

                <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-white">
                      #3 · Adjacent Director (89% Fit)
                    </span>
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-teal-100">
                      14-Col Excel CRM
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-teal-100/90">
                    Cross-functional sponsor · Auto-logs into 3-attempt Bounce Loop if an email bounces
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom 4-KPI Strip */}
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/15 pt-4 sm:grid-cols-4">
              <div>
                <p className="text-xl font-extrabold tabular-nums text-white">Max 3</p>
                <p className="text-[11px] text-teal-100/85">Referees / role</p>
              </div>
              <div>
                <p className="text-xl font-extrabold tabular-nums text-[#48F0C8]">₹999</p>
                <p className="text-[11px] text-teal-100/85">One-time lifetime</p>
              </div>
              <div>
                <p className="text-xl font-extrabold tabular-nums text-white">0%</p>
                <p className="text-[11px] text-teal-100/85">OAuth / ban risk</p>
              </div>
              <div>
                <p className="text-xl font-extrabold tabular-nums text-white">14-Col</p>
                <p className="text-[11px] text-teal-100/85">Excel CRM export</p>
              </div>
            </div>
          </div>
        </section>

        {/* Supported Job Boards Strip */}
        <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0d9488]">
                Universal Job Ingestion
              </p>
              <h2 className="text-lg font-extrabold text-[#111827] dark:text-white">
                Not a job board. Works with all of them.
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
              <Globe className="h-4 w-4 text-[#0d9488]" aria-hidden="true" />
              Paste any job URL or JD text
            </span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {SUPPORTED_BOARDS.map((board) => (
              <span
                key={board}
                className="rounded-full border border-stone-200 bg-[#FAF9F5] px-3.5 py-1.5 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                {board}
              </span>
            ))}
          </div>
        </section>

        {/* Time & Effort Contrast + 4-Step Workflow */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* Manual vs OMG Agent Time Split */}
          <div className="flex flex-col justify-between gap-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0d9488]">
                Daily Time Saved
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-[#111827] dark:text-white">
                15 minutes a day instead of 6 hours of portal spam.
              </h2>
            </div>

            <div className="space-y-3">
              <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900/50 dark:bg-rose-950/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-rose-900 dark:text-rose-200">
                    Applying Cold on Portals
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-700 dark:text-rose-300">
                    <Clock className="h-3.5 w-3.5" /> 6–7 hrs/day
                  </span>
                </div>
                <p className="mt-1 text-xs text-rose-800/90 dark:text-rose-200/80">
                  Generic portal submissions competing against 500+ applicants in automated ATS filters.
                </p>
              </div>

              <div className="rounded-2xl border border-teal-200 bg-teal-50/80 p-4 dark:border-teal-900/50 dark:bg-teal-950/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#0B5E68] dark:text-teal-200">
                    With OMG Agent
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0d9488] dark:text-teal-300">
                    <Clock className="h-3.5 w-3.5" /> 15 mins/day
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-700 dark:text-teal-100/80">
                  Top-3 verified insiders per role, ready-to-copy Recruiter Q&amp;A replies, and a clean Excel CRM.
                </p>
              </div>
            </div>
          </div>

          {/* 4-Step Interactive Workflow */}
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0d9488]">
                  How It Works
                </p>
                <h2 className="text-xl font-extrabold text-[#111827] dark:text-white">
                  Four steps from job URL to Excel CRM
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-[#FAF9F5] px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {playing ? (
                  <>
                    <Pause className="h-3.5 w-3.5" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" /> Play
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {WORKFLOW_STEPS.map((s, idx) => {
                const active = idx === stepIdx;
                return (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => {
                      setStepIdx(idx);
                      setPlaying(false);
                    }}
                    className={`rounded-2xl border p-3.5 text-left transition-all ${
                      active
                        ? 'border-[#0B5E68] bg-[#0B5E68] text-white shadow-sm dark:border-[#0d9488] dark:bg-[#0d9488]'
                        : 'border-stone-200 bg-[#FAF9F5] text-slate-800 hover:border-[#0d9488] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[10px] font-extrabold uppercase tracking-wider ${
                          active ? 'text-teal-200' : 'text-[#0d9488]'
                        }`}
                      >
                        {s.step}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active
                            ? 'bg-white/15 text-white'
                            : 'bg-white text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {s.tag}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-extrabold">{s.title}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-teal-200/80 bg-teal-50/70 p-4 dark:border-teal-900/50 dark:bg-teal-950/30">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B5E68] text-white dark:bg-[#0d9488]">
                <ActiveIcon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[#111827] dark:text-white">
                  {activeStep.step}: {activeStep.title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {activeStep.detail}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Competitive Comparison Table: OMG Agent vs Recurring Subscription Referral Tools */}
        <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0d9488]">
                Honest Cost &amp; Safety Comparison
              </p>
              <h2 className="text-xl font-extrabold text-[#111827] dark:text-white">
                Why pay ₹9,999/year in rent when you can own your workflow for ₹999 once?
              </h2>
            </div>
            <a
              href={LEGAL_CONFIG.topmateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0d9488] dark:bg-[#0d9488]"
            >
              Get ₹999 Lifetime
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 dark:border-slate-800">
                  <th className="py-3 pr-4 font-extrabold text-slate-600 dark:text-slate-400">
                    Capability
                  </th>
                  <th className="rounded-t-xl bg-teal-50 px-4 py-3 font-extrabold text-[#0B5E68] dark:bg-teal-950/60 dark:text-teal-300">
                    OMG Agent (₹999 Once)
                  </th>
                  <th className="px-4 py-3 font-extrabold text-slate-600 dark:text-slate-400">
                    Recurring Referral Subscriptions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/80 dark:divide-slate-800">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="py-3 pr-4 font-bold text-slate-800 dark:text-slate-200">
                      {row.feature}
                    </td>
                    <td className="bg-teal-50/50 px-4 py-3 font-bold text-[#0B5E68] dark:bg-teal-950/30 dark:text-teal-200">
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-[#0d9488]" aria-hidden="true" />
                        {row.omg}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <XCircle className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                        {row.others}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Trust & Safety 4-Card Strip (Deep Teal Signature Surface) */}
        <section className="rounded-3xl bg-gradient-to-br from-[#083D44] via-[#0B5E68] to-[#0D7A7E] p-6 text-white shadow-lg">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-200">
                Trust &amp; Privacy Architecture
              </p>
              <h2 className="text-xl font-extrabold text-white">
                Your data and accounts stay strictly under your control.
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold text-teal-100">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" /> DPDP Act 2023 Ready
            </span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Zero Gmail OAuth',
                desc: 'We never ask for inbox access or read your personal emails.'
              },
              {
                title: 'Zero LinkedIn Bots',
                desc: 'No browser automation or scraping that risks account bans.'
              },
              {
                title: 'AES-GCM Key Vault',
                desc: 'Your API key is encrypted locally in browser IndexedDB.'
              },
              {
                title: '100% Human-Approved',
                desc: 'Nothing is sent without your explicit review and click.'
              }
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm"
              >
                <p className="text-sm font-extrabold text-white">{card.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-teal-100/90">{card.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* E-E-A-T Author Credentials + AEO FAQ */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Author E-E-A-T Card */}
          <section
            aria-label="Founder credentials"
            className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B5E68] text-white dark:bg-[#0d9488]">
                <Award className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0d9488]">
                Built from Hiring-Side Experience
              </p>
              <h2 className="text-xl font-extrabold text-[#111827] dark:text-white">
                Babu Chakraborty
              </h2>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                20 Years in Senior Leadership · IIT Alumnus
              </p>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Built from two decades of reviewing candidates and hiring across global enterprises.
                OMG Agent encodes the exact pre-apply referral discipline that consistently earns
                hiring-manager replies without spamming employees.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 border-t border-stone-200 pt-4 text-[11px] font-bold text-slate-700 dark:border-slate-800 dark:text-slate-300">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF9F5] px-2.5 py-1 dark:bg-slate-800">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#0d9488]" /> Tried &amp; Tested
              </span>
              <a
                href={LEGAL_CONFIG.topmateProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-[#0B5E68] hover:underline dark:bg-teal-950/60 dark:text-teal-300"
              >
                1:1 Executive Advisory →
              </a>
            </div>
          </section>

          {/* AEO / GEO Direct-Answer FAQ */}
          <section
            aria-labelledby="faq-heading"
            className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0d9488]">
              Quick Answers
            </p>
            <h2 id="faq-heading" className="mt-1 text-xl font-extrabold text-[#111827] dark:text-white">
              Frequently Asked Questions
            </h2>
            <div className="mt-4 divide-y divide-stone-200 dark:divide-slate-800">
              {AEO_FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-3">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-3 text-left text-sm font-bold text-[#111827] dark:text-white"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-white/80 py-6 text-center text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-4">
          <span className="font-semibold text-[#111827] dark:text-white">
            OMG Agent © {LEGAL_CONFIG.year} · Use any API Key
          </span>
          <button
            type="button"
            onClick={() => onNavigateLegal('about')}
            className="hover:text-[#0d9488] hover:underline"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => onNavigateLegal('privacy')}
            className="hover:text-[#0d9488] hover:underline"
          >
            Privacy
          </button>
          <button
            type="button"
            onClick={() => onNavigateLegal('terms')}
            className="hover:text-[#0d9488] hover:underline"
          >
            Terms
          </button>
          <button
            type="button"
            onClick={() => onNavigateLegal('refund')}
            className="hover:text-[#0d9488] hover:underline"
          >
            Refund
          </button>
        </div>
      </footer>

      <ExitIntentModal open={exitOpen} onClose={() => setExitOpen(false)} />
    </div>
  );
};
