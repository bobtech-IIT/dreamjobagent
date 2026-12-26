import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  FileDown,
  FileInput,
  Users,
  RotateCw,
  FileBadge,
  Send,
  Table2,
  Pause,
  Play,
  ShoppingBag,
  Sparkles,
  GraduationCap,
  Briefcase,
  Crown
} from 'lucide-react';
import { OmgLogo } from '../Brand/OmgLogo';
import { LEGAL_CONFIG } from '../../constants/legal';
import type { AppView } from '../../types';

interface HomeLoginScreenProps {
  onEnterApp: (target?: AppView) => void;
  onNavigate: (view: AppView) => void;
}

const SLIDES = [
  {
    stage: 'Stage 1',
    title: 'Paste Job',
    headline: 'Drop any JD or job URL.',
    summary: 'Instantly reads role, company, and Job ID — even before you apply.',
    metric: 'Pre-Apply',
    icon: FileInput
  },
  {
    stage: 'Stage 2',
    title: 'Top 3–5 Leads',
    headline: 'Know exactly who to ask.',
    summary: 'Picks the top 3 or 5 best-fit employees out of hundreds at that company.',
    metric: 'Best-Fit Ranked',
    icon: Users
  },
  {
    stage: 'Stage 3',
    title: 'Bounce Loop',
    headline: 'Official work emails + backups.',
    summary: 'Computes corporate email patterns with 3 retries & LinkedIn backup.',
    metric: '3 retries + backup',
    icon: RotateCw
  },
  {
    stage: 'Stage 4',
    title: 'LinkedIn ID',
    headline: '1-click jump to the real profile.',
    summary: 'Opens official LinkedIn profile lookups safely — zero scraping.',
    metric: '1-Click Safe',
    icon: FileBadge
  },
  {
    stage: 'Stage 5',
    title: 'Excel Sheet',
    headline: 'Ready-to-use referral list.',
    summary: 'Exports Name, Title, Email, LinkedIn ID & notes straight to .xlsx.',
    metric: 'Instant .xlsx',
    icon: Send
  },
  {
    stage: 'Stage 6',
    title: 'CRM',
    headline: 'Track every referral & reply.',
    summary: 'Keep every follow-up organized across Excel & Google Sheets.',
    metric: 'Phase 2: CV Match',
    icon: Table2
  }
];

export const HomeLoginScreen: React.FC<HomeLoginScreenProps> = ({
  onEnterApp,
  onNavigate
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [playing]);

  const current = SLIDES[activeSlide];
  const SlideIcon = current.icon;

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-[#1e293b] dark:bg-[#0b1120] dark:text-slate-100">
      {/* Compact Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
          <OmgLogo size="sm" showMission />
          <div className="flex items-center gap-2">
            <a
              href="./OMG-Agent-Setup-Guide.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#0f2a4a] hover:border-[#0d9488] sm:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <FileDown className="h-3.5 w-3.5 text-[#0d9488]" /> Setup Guide
            </a>
            <button
              type="button"
              onClick={() => onNavigate('checkout')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f2a4a] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1a3f6b] dark:bg-[#0d9488]"
            >
              <ShoppingBag className="h-3.5 w-3.5" /> Get ₹999
            </button>
          </div>
        </div>
      </header>

      {/* Main Hero */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6 lg:py-12 space-y-12">
        <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left Copy */}
          <div className="space-y-5 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
              <Sparkles className="h-3.5 w-3.5 text-[#0d9488]" />
              Use any API Key · Own Forever (₹999 One-Time)
            </div>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[#0f2a4a] sm:text-5xl dark:text-white">
              200+ Applications. Zero Replies.{' '}
              <span className="text-[#0d9488]">Get Referred Instead.</span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              Stop disappearing inside the ATS black hole. Paste any job to find the <strong>Top 3–5 best-fit employees</strong>, get their <strong>Email + LinkedIn ID</strong>, and export your ready-to-use <strong>Excel CRM</strong>.
            </p>

            {/* Who it's for */}
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[#0f2a4a] shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <GraduationCap className="h-3.5 w-3.5 text-[#0d9488]" /> Freshers
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[#0f2a4a] shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <Briefcase className="h-3.5 w-3.5 text-[#0d9488]" /> Mid-Career
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[#0f2a4a] shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <Crown className="h-3.5 w-3.5 text-[#0d9488]" /> Senior Leaders
              </span>
            </div>

            {/* Founder Credibility Line */}
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200">
              <Award className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>Built by someone in senior leadership for 20 years, an IIT alumnus</strong>, who knows this exact technique — <strong>tried and tested</strong>.
              </span>
            </div>

            {/* Primary CTAs */}
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onEnterApp('dashboard')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0d9488] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-teal-600/20 hover:bg-[#0f766e] transition"
              >
                Enter App (Free Demo) <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href={LEGAL_CONFIG.topmateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0f2a4a] px-6 py-3.5 text-sm font-extrabold text-white hover:bg-[#1a3f6b] transition"
              >
                Buy Lifetime — ₹999
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-[#0d9488]" /> Zero monthly fees</span>
              <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-[#0d9488]" /> 100% private &amp; local</span>
              <a href="./OMG-Agent-Setup-Guide.pdf" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#0d9488] underline-offset-2 hover:underline">
                <FileDown className="h-3.5 w-3.5" /> Download 2-Page Setup Guide (PDF)
              </a>
            </div>
          </div>

          {/* Right Hero Visual */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#0f2a4a] shadow-2xl dark:border-slate-700">
              <img
                src="./omg-hero-showcase.jpg"
                alt="From ignored resumes to warm referrals with OMG Agent"
                className="h-auto w-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Auto-Navigating Stage 1 to Stage 6 Slider */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-extrabold text-[#0f2a4a] sm:text-xl dark:text-white">
                How You Land Your Dream Job — Stage 1 to Stage 6
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Short, clear, repeatable. Click any stage or sit back and watch.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause stage slider' : 'Play stage slider'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0f2a4a] hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? 'Auto' : 'Paused'}
            </button>
          </div>

          {/* Stage Selector Pills */}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 mb-5">
            {SLIDES.map((s, idx) => {
              const active = idx === activeSlide;
              return (
                <button
                  key={s.stage}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  className={`rounded-xl border px-2 py-2 text-center transition ${
                    active
                      ? 'border-[#0d9488] bg-[#0f2a4a] text-white shadow-sm dark:bg-[#0d9488]'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-[#0d9488] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                  }`}
                >
                  <div className={`text-[10px] font-bold uppercase ${active ? 'text-teal-300 dark:text-white' : 'text-[#0d9488]'}`}>
                    {s.stage}
                  </div>
                  <div className="mt-0.5 truncate text-xs font-extrabold">{s.title}</div>
                </button>
              );
            })}
          </div>

          {/* Active Slide Card */}
          <div className="grid grid-cols-1 items-center gap-6 rounded-2xl bg-gradient-to-br from-[#0f2a4a] to-[#134e4a] p-6 text-white sm:grid-cols-12 sm:p-8">
            <div className="space-y-3 sm:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-200">
                <SlideIcon className="h-3.5 w-3.5" /> {current.stage} · {current.title}
              </div>
              <h3 className="text-2xl font-extrabold sm:text-3xl">{current.headline}</h3>
              <p className="max-w-lg text-sm text-slate-200">{current.summary}</p>
            </div>
            <div className="flex flex-col items-start gap-3 sm:col-span-4 sm:items-end">
              <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur-xs text-center sm:text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-teal-200">Outcome</div>
                <div className="mt-1 text-xl font-extrabold text-white">{current.metric}</div>
              </div>
              <div className="flex gap-1.5">
                {SLIDES.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to Stage ${idx + 1}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === activeSlide ? 'w-7 bg-teal-300' : 'w-2 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Simple Trust Row */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-lg font-extrabold text-[#0d9488]">Bounce Loop</div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              3 smart email retries, then instant LinkedIn backup. Zero dead ends.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-lg font-extrabold text-[#0d9488]">Top 3–5 Leads</div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Pinpoints the best-fit employees to refer you — even before you apply.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-lg font-extrabold text-[#0d9488]">CRM</div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Every contact, reply, and follow-up synced cleanly with Excel &amp; Sheets.
            </p>
          </div>
        </section>
      </main>

      {/* Clean Concise Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-2 px-4 text-xs text-slate-600 sm:flex-row sm:px-6 dark:text-slate-400">
          <div>
            <strong className="text-[#0f2a4a] dark:text-white">OMG Agent © 2026</strong> •{' '}
            <strong className="text-[#0d9488]">Use any API Key</strong>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-medium">
            <a href="./OMG-Agent-Setup-Guide.pdf" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#0d9488] hover:underline">
              Setup Guide (PDF)
            </a>
            <button type="button" onClick={() => onNavigate('about')} className="hover:text-[#0d9488]">About</button>
            <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-[#0d9488]">Privacy</button>
            <button type="button" onClick={() => onNavigate('terms')} className="hover:text-[#0d9488]">Terms</button>
          </div>
        </div>
      </footer>
    </div>
  );
};
