import React, { useEffect, useRef } from 'react';
import {
  Building2,
  MailCheck,
  Target,
  RefreshCw,
  Inbox,
  Linkedin,
  PlusCircle,
  Table2,
  GitBranch,
  FileInput,
  Users,
  AtSign,
  FileBadge,
  RotateCw,
  BarChart3,
  XCircle,
  CheckCircle2,
  ArrowRight,
  FileDown,
  Home
} from 'lucide-react';
import {
  Chart,
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js';
import type { AppView, CandidateProfile, SentRecord } from '../../types';

Chart.register(DoughnutController, ArcElement, Tooltip, Legend);

interface DashboardViewProps {
  profile: CandidateProfile;
  records: SentRecord[];
  darkMode: boolean;
  onNavigate: (view: AppView) => void;
  onLoadPublicRepoBatch: () => Promise<void>;
  onOpenHome: () => void;
  loadingSample: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  records,
  darkMode,
  onNavigate,
  onLoadPublicRepoBatch,
  onOpenHome,
  loadingSample
}) => {
  const outcomeCanvasRef = useRef<HTMLCanvasElement>(null);
  const outcomeChartRef = useRef<Chart | null>(null);

  const total = records.length;
  const uniqueCompanies = new Set(records.map((r) => r.company.trim().toLowerCase())).size;
  const live = records.filter((r) => r.status === 'live').length;
  const deliveredOnly = records.filter((r) => r.status === 'delivered').length;
  const retried = records.filter((r) => r.status === 'retried').length;
  const dropped = records.filter((r) => r.status === 'dropped').length;
  const netDelivered = live + deliveredOnly + retried;
  const firstPass = records.filter(
    (r) => (r.status === 'live' || r.status === 'delivered') && r.attempts === 1
  ).length;
  const retriedPool = records.filter((r) => r.attempts > 1 || r.bouncedEmails.length > 0);
  const recovered = retriedPool.filter((r) => r.status !== 'dropped').length;

  const netPct = total > 0 ? Math.round((netDelivered / total) * 100) : 0;
  const firstPassPct = total > 0 ? ((firstPass / total) * 100).toFixed(1) : '0.0';
  const recoveryPct = retriedPool.length > 0 ? Math.round((recovered / retriedPool.length) * 100) : 100;

  useEffect(() => {
    const textColor = darkMode ? '#cbd5e1' : '#334155';
    const borderColor = darkMode ? '#0f172a' : '#ffffff';

    if (outcomeCanvasRef.current) {
      outcomeChartRef.current?.destroy();
      outcomeChartRef.current = new Chart(outcomeCanvasRef.current, {
        type: 'doughnut',
        data: {
          labels: ['Replies / Live', 'Delivered', 'Bounce Recovery', 'LinkedIn Fallback'],
          datasets: [
            {
              data: [live, deliveredOnly, retried, dropped],
              backgroundColor: ['#0d9488', '#0f2a4a', '#d97706', '#e11d48'],
              borderColor,
              borderWidth: 3
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '66%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: textColor, boxWidth: 12, padding: 12, font: { size: 11 } }
            }
          }
        }
      });
    }

    return () => {
      outcomeChartRef.current?.destroy();
    };
  }, [records, darkMode, live, deliveredOnly, retried, dropped]);

  const kpis = [
    { label: 'Companies', value: uniqueCompanies, sub: 'Targets', icon: <Building2 className="h-4 w-4 text-[#0f2a4a] dark:text-sky-400" /> },
    { label: 'Delivered', value: netDelivered, sub: `${netPct}% reach`, icon: <MailCheck className="h-4 w-4 text-[#0d9488]" /> },
    { label: 'First-Pass', value: `${firstPassPct}%`, sub: `${firstPass}/${total} Try #1`, icon: <Target className="h-4 w-4 text-sky-600" /> },
    { label: 'Bounce Loop', value: `${recoveryPct}%`, sub: `${recovered}/${retriedPool.length} saved`, icon: <RefreshCw className="h-4 w-4 text-amber-600" /> },
    { label: 'Replies', value: live, sub: 'Live inbox', icon: <Inbox className="h-4 w-4 text-teal-600" /> },
    { label: 'LinkedIn', value: dropped, sub: 'Backup ready', icon: <Linkedin className="h-4 w-4 text-rose-600" /> }
  ];

  const outcomes = [
    {
      pain: '200+ cold portal applications ignored',
      outcome: 'Warm insider referrals',
      metric: '5× higher visibility',
      beforePct: 12,
      afterPct: 86
    },
    {
      pain: 'Guessed work emails silently bouncing',
      outcome: 'Bounce Loop',
      metric: '3 auto-retries → LinkedIn',
      beforePct: 28,
      afterPct: 92
    },
    {
      pain: 'Hundreds of employees — no clue whom to ask',
      outcome: 'Top 3–5 Leads',
      metric: 'Best-fit ranked',
      beforePct: 18,
      afterPct: 95
    },
    {
      pain: 'Lost follow-ups across tabs & sheets',
      outcome: 'CRM',
      metric: 'One Excel-ready hub',
      beforePct: 20,
      afterPct: 96
    }
  ];

  const stages = [
    { num: '1', title: 'Paste Job', desc: 'JD or URL.', icon: <FileInput className="h-4 w-4" /> },
    { num: '2', title: 'Top 3–5 Leads', desc: 'Best-fit people.', icon: <Users className="h-4 w-4" /> },
    { num: '3', title: 'Bounce Loop', desc: 'Email + backup.', icon: <AtSign className="h-4 w-4" /> },
    { num: '4', title: 'LinkedIn ID', desc: '1-click link.', icon: <FileBadge className="h-4 w-4" /> },
    { num: '5', title: 'Excel Sheet', desc: 'Export .xlsx.', icon: <RotateCw className="h-4 w-4" /> },
    { num: '6', title: 'CRM', desc: 'Track replies.', icon: <BarChart3 className="h-4 w-4" /> }
  ];

  return (
    <div className="space-y-6">
      {/* Compact Command Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[11px] font-bold text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
              {profile.name} · Use any API Key
            </span>
            <h1 className="text-xl font-extrabold tracking-tight text-[#0f2a4a] sm:text-2xl dark:text-white">
              Command Center
            </h1>
            <p className="max-w-xl text-xs text-slate-600 sm:text-sm dark:text-slate-400">
              Turn cold roles into warm referrals with <strong>Top 3 Referees</strong>, <strong>Bounce Loop</strong>, and your unified <strong>CRM</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('ingest')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f2a4a] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#1a3f6b] dark:bg-[#0d9488]"
            >
              <PlusCircle className="h-4 w-4" /> Add Job
            </button>
            <button
              type="button"
              onClick={onLoadPublicRepoBatch}
              disabled={loadingSample}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2.5 text-xs font-bold text-teal-900 hover:bg-teal-100 disabled:opacity-60 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200"
            >
              <GitBranch className="h-4 w-4" /> {loadingSample ? 'Loading...' : 'Load Sample'}
            </button>
            <a
              href="./OMG-Agent-Setup-Guide.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-[#0f2a4a] hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <FileDown className="h-4 w-4 text-[#0d9488]" /> Setup Guide
            </a>
            <button
              type="button"
              onClick={onOpenHome}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Home className="h-4 w-4" /> Home
            </button>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>{k.label}</span>
              {k.icon}
            </div>
            <div className="mt-2 font-mono-code text-2xl font-bold text-[#0f2a4a] dark:text-white">
              {k.value}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Outcome-Based Impact Section (Replaces useless Email Pattern chart) + Live Outcome Donut */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#0f2a4a] dark:text-white">
                Pain Point → Real Outcome
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Built for freshers, mid-career &amp; senior leaders to beat the ATS black hole.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sent')}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-[#0f2a4a] hover:bg-teal-50 dark:bg-slate-800 dark:text-teal-300"
            >
              <Table2 className="h-3.5 w-3.5" /> View Log
            </button>
          </div>

          <div className="mt-4 space-y-3.5">
            {outcomes.map((o) => (
              <div
                key={o.outcome}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                    <span className="line-through decoration-rose-400/70">{o.pain}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-extrabold text-[#0f2a4a] dark:text-teal-300">
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                    <span>{o.outcome}</span>
                    <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-900 dark:bg-teal-950 dark:text-teal-200">
                      {o.metric}
                    </span>
                  </div>
                </div>
                <div className="mt-2.5 grid grid-cols-12 items-center gap-2">
                  <span className="col-span-2 text-[10px] font-bold text-slate-400">Before</span>
                  <div className="col-span-10 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className="h-full rounded-full bg-rose-400/80" style={{ width: `${o.beforePct}%` }} />
                  </div>
                  <span className="col-span-2 text-[10px] font-bold text-[#0d9488]">OMG</span>
                  <div className="col-span-10 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0f2a4a] to-[#0d9488]"
                      style={{ width: `${o.afterPct}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-extrabold text-[#0f2a4a] dark:text-white">Live Outreach Outcomes</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Real-time breakdown of your active campaign</p>
          <div className="relative mt-4 flex-1 min-h-[240px] w-full">
            <canvas ref={outcomeCanvasRef} aria-label="Live outreach outcomes doughnut chart" />
          </div>
        </section>
      </div>

      {/* Stage 1 to Stage 6 Strip */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#0f2a4a] dark:text-white">How It Works — Stage 1 to Stage 6</h2>
          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-900 border border-teal-200 dark:bg-teal-950 dark:text-teal-300 dark:border-teal-800">
            Simple · Fast · Repeatable
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {stages.map((s) => (
            <div
              key={s.num}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
            >
              <div className="mb-1 flex items-center justify-between text-[#0d9488]">
                <span className="text-[10px] font-extrabold uppercase">Stage {s.num}</span>
                {s.icon}
              </div>
              <div className="text-xs font-extrabold text-[#0f2a4a] dark:text-white">{s.title}</div>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
