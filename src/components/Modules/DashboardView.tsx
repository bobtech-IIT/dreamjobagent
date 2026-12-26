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
  BarChart3
} from 'lucide-react';
import {
  Chart,
  DoughnutController,
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
} from 'chart.js';
import type { AppView, CandidateProfile, SentRecord } from '../../types';

Chart.register(
  DoughnutController,
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
);

interface DashboardViewProps {
  profile: CandidateProfile;
  records: SentRecord[];
  darkMode: boolean;
  onNavigate: (view: AppView) => void;
  onLoadPublicRepoBatch: () => Promise<void>;
  loadingSample: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  records,
  darkMode,
  onNavigate,
  onLoadPublicRepoBatch,
  loadingSample
}) => {
  const outcomeCanvasRef = useRef<HTMLCanvasElement>(null);
  const patternCanvasRef = useRef<HTMLCanvasElement>(null);
  const outcomeChartRef = useRef<Chart | null>(null);
  const patternChartRef = useRef<Chart | null>(null);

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
    const gridColor = darkMode ? 'rgba(148,163,184,0.14)' : 'rgba(15,42,74,0.08)';
    const borderColor = darkMode ? '#0f172a' : '#ffffff';

    if (outcomeCanvasRef.current) {
      outcomeChartRef.current?.destroy();
      outcomeChartRef.current = new Chart(outcomeCanvasRef.current, {
        type: 'doughnut',
        data: {
          labels: ['Live Inbox (Reply/OOO)', 'Delivered (Try #1)', 'Retried & Delivered', 'LinkedIn-Only (Dropped)'],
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
          cutout: '64%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: textColor, boxWidth: 12, padding: 12, font: { size: 11 } }
            }
          }
        }
      });
    }

    if (patternCanvasRef.current) {
      patternChartRef.current?.destroy();
      const buckets: Record<string, number> = {
        'first.last': 0,
        'finitial+last': 0,
        first_last: 0,
        first: 0,
        firstlast: 0,
        Dropped: 0
      };
      records.forEach((r) => {
        if (r.status === 'dropped') {
          buckets.Dropped += 1;
          return;
        }
        const p = (r.pattern || '').toLowerCase();
        if (p.includes('first.last')) buckets['first.last'] += 1;
        else if (p.includes('finitial')) buckets['finitial+last'] += 1;
        else if (p.includes('first_last')) buckets.first_last += 1;
        else if (p.includes('firstlast')) buckets.firstlast += 1;
        else if (p.includes('first')) buckets.first += 1;
        else buckets['first.last'] += 1;
      });

      patternChartRef.current = new Chart(patternCanvasRef.current, {
        type: 'bar',
        data: {
          labels: Object.keys(buckets),
          datasets: [
            {
              label: 'Resolved Contacts',
              data: Object.values(buckets),
              backgroundColor: ['#0f2a4a', '#0284c7', '#0d9488', '#6366f1', '#d97706', '#e11d48'],
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
            y: {
              beginAtZero: true,
              ticks: { stepSize: 1, color: textColor, font: { size: 11 } },
              grid: { color: gridColor }
            }
          }
        }
      });
    }

    return () => {
      outcomeChartRef.current?.destroy();
      patternChartRef.current?.destroy();
    };
  }, [records, darkMode, live, deliveredOnly, retried, dropped]);

  const kpis = [
    { label: 'Target Companies', value: uniqueCompanies, sub: 'Unique employers', icon: <Building2 className="h-4 w-4 text-[#0f2a4a] dark:text-sky-400" /> },
    { label: 'Emails Delivered', value: netDelivered, sub: `${netPct}% net delivery`, icon: <MailCheck className="h-4 w-4 text-[#0d9488]" /> },
    { label: 'First-Pass Hits', value: `${firstPassPct}%`, sub: `${firstPass} of ${total} on Try #1`, icon: <Target className="h-4 w-4 text-sky-600" /> },
    { label: 'Bounce Recovery', value: `${recoveryPct}%`, sub: `${recovered}/${retriedPool.length} retried (max 3)`, icon: <RefreshCw className="h-4 w-4 text-amber-600" /> },
    { label: 'Active Replies', value: live, sub: 'Confirmed live inbox', icon: <Inbox className="h-4 w-4 text-teal-600" /> },
    { label: 'LinkedIn-Only', value: dropped, sub: 'Dropped after 3 tries', icon: <Linkedin className="h-4 w-4 text-rose-600" /> }
  ];

  const stages = [
    { num: '1', title: 'Universal Ingest', desc: 'Parses JD text, ATS URL, or CSV/XLSX & classifies Track + Mode A/B.', icon: <FileInput className="h-4 w-4" /> },
    { num: '2', title: 'Insider Discovery', desc: 'Targets Hiring Manager, Functional Peer, Dean, or PI cleanly.', icon: <Users className="h-4 w-4" /> },
    { num: '3', title: 'Pattern Waterfall', desc: 'Ranks top corporate formats (first.last, finitial+last, etc.).', icon: <AtSign className="h-4 w-4" /> },
    { num: '4', title: 'Smart CV & Copy', desc: 'Routes Exec vs. Academic CV + drafts email & ≤300c LI note.', icon: <FileBadge className="h-4 w-4" /> },
    { num: '5', title: '3-Try Bounce Loop', desc: 'Auto-promotes Try #2/#3; drops cleanly to LinkedIn-only on #3.', icon: <RotateCw className="h-4 w-4" /> },
    { num: '6', title: 'CRM & 14-Col Log', desc: 'Tracks replies & syncs bi-directionally with Excel/Sheets.', icon: <BarChart3 className="h-4 w-4" /> }
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[11px] font-bold text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
              Active Profile: {profile.name} · Local-First BYOK
            </span>
            <h1 className="text-xl font-extrabold tracking-tight text-[#0f2a4a] sm:text-2xl dark:text-white">
              Command Center Dashboard
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
              Structured referral outreach, 3-attempt corporate email pattern resolution, multi-CV routing, and bi-directional 14-column Excel/Google Sheets CRM — zero recurring SaaS fees.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('ingest')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f2a4a] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#1a3f6b] dark:bg-[#0d9488]"
            >
              <PlusCircle className="h-4 w-4" /> Run New Job / CSV
            </button>
            <button
              type="button"
              onClick={onLoadPublicRepoBatch}
              disabled={loadingSample}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2.5 text-xs font-bold text-teal-900 hover:bg-teal-100 disabled:opacity-60 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200"
            >
              <GitBranch className="h-4 w-4" /> {loadingSample ? 'Fetching...' : 'Load Public Repo Sample'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sent')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-[#0f2a4a] hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Table2 className="h-4 w-4" /> Bounce Log
            </button>
          </div>
        </div>
      </section>

      {/* Executive KPI Strip */}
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

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold text-[#0f2a4a] dark:text-white">Delivery Outcome Breakdown</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Live status across all tracked outreach threads</p>
          <div className="relative mt-4 h-64 w-full">
            <canvas ref={outcomeCanvasRef} aria-label="Delivery outcome doughnut chart" />
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold text-[#0f2a4a] dark:text-white">Corporate Email Pattern Distribution</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Winning work email formats resolved by 3-try waterfall</p>
          <div className="relative mt-4 h-64 w-full">
            <canvas ref={patternCanvasRef} aria-label="Corporate email pattern bar chart" />
          </div>
        </div>
      </div>

      {/* 6-Stage Precision Pipeline Map */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0f2a4a] dark:text-white">6-Stage Precision Pipeline Map</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Deterministic rules + user BYOK AI execution — strictly human-in-the-loop</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-[#0f2a4a] dark:bg-slate-800 dark:text-teal-300">
            Sample Source: Public GitHub Open Repos
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {stages.map((s) => (
            <div
              key={s.num}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950"
            >
              <div className="mb-1.5 flex items-center justify-between text-[#0d9488]">
                <span className="text-[10px] font-extrabold uppercase tracking-wider">Stage {s.num}</span>
                {s.icon}
              </div>
              <div className="text-xs font-bold text-[#0f2a4a] dark:text-white">{s.title}</div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
