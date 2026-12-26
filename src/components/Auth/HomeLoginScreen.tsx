import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ShieldCheck,
  Lock,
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
import type { OtpSession } from '../../security/otpAuth';
import {
  createSessionFromGoogleJwt,
  getConfiguredGoogleClientId,
  setConfiguredGoogleClientId
} from '../../security/googleAuth';
import { ExitIntentModal } from './ExitIntentModal';
import type { AppView } from '../../types';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: { credential: string }) => void;
            auto_select?: boolean;
          }) => void;
          renderButton: (
            el: HTMLElement,
            options: {
              theme?: string;
              size?: string;
              width?: number;
              text?: string;
              shape?: string;
            }
          ) => void;
          prompt: () => void;
        };
      };
    };
  }
}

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
  const [clientId, setClientId] = useState('');
  const [clientIdDraft, setClientIdDraft] = useState('');
  const [showSetup, setShowSetup] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [exitOpen, setExitOpen] = useState(false);
  const [exitShownOnce, setExitShownOnce] = useState(false);

  const googleBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getConfiguredGoogleClientId().then((id) => {
      setClientId(id);
      setClientIdDraft(id);
    });
  }, []);

  // Initialize official Google Identity Services Sign-In popup + One Tap
  useEffect(() => {
    if (!clientId) return;
    let tries = 0;
    const init = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) {
        if (tries < 20) {
          tries += 1;
          window.setTimeout(init, 250);
        }
        return;
      }
      window.google.accounts.id.initialize({
        client_id: clientId,
        auto_select: true,
        callback: async (response) => {
          try {
            setErrorMsg('');
            const session = await createSessionFromGoogleJwt(response.credential);
            onAuthenticated(session);
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed.');
          }
        }
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'filled_blue',
        size: 'large',
        width: 340,
        text: 'continue_with',
        shape: 'pill'
      });
      window.google.accounts.id.prompt();
    };
    init();
  }, [clientId, onAuthenticated]);

  // Slow step-by-step showcase
  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % WORKFLOW_STEPS.length);
    }, 5000);
    return () => window.clearInterval(t);
  }, [playing]);

  // Exit-intent lead magnet popup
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

  const active = WORKFLOW_STEPS[stepIdx];
  const StepIcon = active.icon;

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-[#1e293b] dark:bg-[#0b1120] dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
          <OmgLogo size="sm" showMission />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setExitOpen(true)}
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0d9488] sm:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Gift className="h-3.5 w-3.5 text-[#0d9488]" /> Free Guide &amp; Coupon
            </button>
            <a
              href={LEGAL_CONFIG.topmateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f2a4a] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#1a3f6b] dark:bg-[#0d9488]"
            >
              Get Lifetime — ₹999
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6 lg:py-12 space-y-12">
        <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Hero */}
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-[#0f2a4a] shadow-2xs dark:border-slate-700 dark:bg-slate-900 dark:text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0d9488]" />
              2 Free Fetches After Sign-In · Use any API Key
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

          {/* Right: 1-Click Google Popup Sign-In Card */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-900 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  <Lock className="h-3 w-3" /> 1-Click Google Sign-In
                </span>
                <span className="text-[11px] font-semibold text-slate-500">Free: 2 Fetches</span>
              </div>

              <h2 className="mt-3 text-xl font-extrabold text-[#0f2a4a] dark:text-white">
                Continue with Google
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                No passwords. No OTP waiting. Sign in instantly with your Gmail account already open in your browser.
              </p>

              <div className="mt-6 flex min-h-[52px] flex-col items-center justify-center gap-3">
                {clientId ? (
                  <div ref={googleBtnRef} className="flex justify-center" />
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSetup(true)}
                    className="flex w-full items-center justify-center gap-2.5 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#0f2a4a] shadow-xs hover:bg-slate-50 transition dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46c-.28 1.49-1.12 2.75-2.38 3.6v2.99h3.85c2.25-2.07 3.59-5.12 3.59-8.8z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-2.99c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.27v3.12C3.25 21.33 7.31 24 12 24z" />
                      <path fill="#FBBC05" d="M5.25 14.28A7.2 7.2 0 0 1 4.88 12c0-.79.14-1.56.37-2.28V6.6H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.4l3.98-3.12z" />
                      <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.67 1.27 6.6l3.98 3.12c.95-2.85 3.61-4.97 6.75-4.97z" />
                    </svg>
                    Continue with Google
                  </button>
                )}

                {errorMsg && (
                  <p className="w-full rounded-lg bg-rose-50 px-3 py-2 text-center text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                    {errorMsg}
                  </p>
                )}
              </div>

              <ul className="mt-6 space-y-2 border-t border-slate-200 pt-4 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#0d9488]" /> <strong>2 free fetches</strong> — use your own API key to test live</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#0d9488]" /> Setup Guide PDF unlocks immediately after sign-in</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#0d9488]" /> Zero monthly fees — ₹999 lifetime on Topmate</li>
              </ul>
            </div>
          </aside>
        </section>

        {/* Step-by-Step Showcase */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[#0f2a4a] dark:text-white">
                How OMG Agent Works (Step-by-Step)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Preview the exact workflow you unlock right after Google Sign-In.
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
            <button type="button" onClick={() => setShowSetup(true)} className="text-slate-400 hover:text-[#0d9488]">
              Owner Setup
            </button>
          </div>
        </div>
      </footer>

      <ExitIntentModal open={exitOpen} onClose={() => setExitOpen(false)} />

      {/* Simple Non-Technical Google Sign-In Setup Popup */}
      {showSetup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-setup-title"
        >
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between">
              <div>
                <h2 id="google-setup-title" className="text-lg font-extrabold text-[#0f2a4a] dark:text-white">
                  Enable Google Sign-In (1-Time)
                </h2>
                <p className="text-xs text-slate-500">Zero code needed. Takes ~2 minutes, completely free.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowSetup(false)}
                className="rounded-lg px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Close
              </button>
            </div>

            <ol className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
              <li>1. Open <strong>console.cloud.google.com/apis/credentials</strong></li>
              <li>2. Click <strong>Create Credentials → OAuth client ID → Web application</strong></li>
              <li>3. Under <strong>Authorized JavaScript origins</strong>, add: <code className="font-mono-code font-bold text-[#0d9488]">https://bobtech-iit.github.io</code></li>
              <li>4. Copy the generated <strong>Client ID</strong> (ends in <code className="font-mono-code">.apps.googleusercontent.com</code>) and paste it below:</li>
            </ol>

            <input
              type="text"
              value={clientIdDraft}
              onChange={(e) => setClientIdDraft(e.target.value)}
              placeholder="123456-abc.apps.googleusercontent.com"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono-code text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />

            <button
              type="button"
              onClick={async () => {
                await setConfiguredGoogleClientId(clientIdDraft);
                setClientId(clientIdDraft.trim());
                setShowSetup(false);
              }}
              className="w-full rounded-xl bg-[#0d9488] py-2.5 text-xs font-extrabold text-white hover:bg-[#0f766e]"
            >
              Save Google Client ID
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
