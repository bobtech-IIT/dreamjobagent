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
  ChevronDown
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
    detail: 'Extract company, role title, and Job ID from Apple, Microsoft, Google, LinkedIn, Greenhouse, or Lever.',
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
    detail: 'Save confirmed contacts into a 14-column Excel workbook to track every follow-up and reply.',
    tag: 'CRM',
    icon: Table2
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
    q: 'Is my LinkedIn account safe?',
    a: 'Yes. OMG Agent never scrapes LinkedIn or automates clicks. Every profile check opens an official LinkedIn URL in a new tab, and you send each message yourself.'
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
      setErrorMsg('Enter a valid email address.');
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
              <span className="hidden sm:inline">Free Prompts &amp; ₹200 Code</span>
              <span className="sm:hidden">Free Guide</span>
            </button>
            <a
              href={LEGAL_CONFIG.topmateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-[#0f2a4a] px-3 py-1.5 text-[11px] font-bold text-white whitespace-nowrap hover:bg-[#1a3f6b] sm:px-3.5 sm:text-xs dark:bg-[#0d9488]"
            >
              Buy ₹999
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6 lg:py-12 space-y-12">
        {/* Hero Section */}
        <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-[#0f2a4a] shadow-2xs dark:border-slate-700 dark:bg-slate-900 dark:text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0d9488]" />
              2 Free Searches · Use any API Key
            </div>

            <h1 className="text-3xl font-extrabold leading-[1.12] tracking-tight text-[#0f2a4a] sm:text-5xl dark:text-white">
              Find the Top 3 Employees to{' '}
              <span className="text-[#0d9488]">Refer You Before Applying.</span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              Cold portal applications rarely get read. OMG Agent extracts your target role at Apple, Microsoft, Google, or Nifty 500 firms, narrows outreach to <strong>3 contacts per job</strong>, checks mail servers via DNS MX, and exports to Excel.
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

            {/* E-E-A-T Author Credentials */}
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <Award className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" />
              <span>
                <strong className="text-[#0f2a4a] dark:text-white">Built by Babu Chakraborty</strong> — 20 years in senior leadership, IIT alumnus. Documented from real enterprise hiring and referral workflows.
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#0f2a4a] shadow-xl dark:border-slate-700">
              <img
                src="./omg-hero-showcase.jpg"
                alt="OMG Agent workflow turning job postings into 3 verified referral leads and an Excel CRM"
                width={1280}
                height={720}
                loading="eager"
                className="h-auto w-full object-cover"
              />
            </div>
          </div>

          {/* Login Card */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-900 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  Demo Access
                </span>
                <span className="text-[11px] font-semibold text-slate-500">2 Free Searches</span>
              </div>

              <h2 className="mt-3 text-xl font-extrabold text-[#0f2a4a] dark:text-white">
                Sign In with Email
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Enter your email to open the workspace and test 2 referral searches free.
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
                  {busy ? 'Opening...' : 'Open Workspace'} <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <ul className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#0d9488]" /> 2 free searches with your own API key</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#0d9488]" /> 2-page Setup Guide PDF included inside</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#0d9488]" /> ₹999 one-time lifetime license</li>
              </ul>
            </div>
          </aside>
        </section>

        {/* 4-Step Workflow */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[#0f2a4a] dark:text-white">
                How OMG Agent Works
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Four steps from job link to verified Excel referral sheet.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? 'Pause' : 'Play'}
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
                  aria-label={`Step ${idx + 1}`}
                  onClick={() => setStepIdx(idx)}
                  className={`h-2 rounded-full transition-all ${idx === stepIdx ? 'w-7 bg-teal-300' : 'w-2 bg-white/35'}`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* AEO / GEO Frequently Asked Questions (Direct 40-word answers for Google & AI Search) */}
        <section
          aria-labelledby="faq-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 id="faq-heading" className="text-lg font-extrabold text-[#0f2a4a] dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Clear answers on pricing, privacy, LinkedIn safety, and BYOK API keys.
          </p>

          <div className="mt-5 divide-y divide-slate-200 dark:divide-slate-800">
            {AEO_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-3.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-3 text-left text-sm font-bold text-[#0f2a4a] dark:text-white"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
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
