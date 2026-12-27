import React, { useMemo, useState, useEffect } from 'react';
import { RotateCw, ExternalLink, Copy, Mail, X, Trash2 } from 'lucide-react';
import type { CandidateProfile, OutreachStatus, SentRecord } from '../../types';
import {
  buildGmailComposeUrl,
  resolveLinkedInUrls
} from '../../utils/emailPatterns';

interface SentLogViewProps {
  records: SentRecord[];
  profile: CandidateProfile;
  onBounceRetry: (id: string) => Promise<void>;
  onToggleLive: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  inspectId: string | null;
  onSetInspectId: (id: string | null) => void;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
}

export const SentLogView: React.FC<SentLogViewProps> = ({
  records,
  profile,
  onBounceRetry,
  onToggleLive,
  onDelete,
  inspectId,
  onSetInspectId,
  onNotify
}) => {
  const [filter, setFilter] = useState<'all' | OutreachStatus>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false;
      if (!q) return true;
      return `${r.company} ${r.role} ${r.insider} ${r.activeEmail} ${r.statusNote}`
        .toLowerCase()
        .includes(q);
    });
  }, [records, filter, search]);

  const inspected = records.find((r) => r.id === inspectId) || null;

  useEffect(() => {
    if (!inspected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSetInspectId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspected, onSetInspectId]);

  const badgeClass = (s: OutreachStatus) => {
    if (s === 'live') return 'bg-teal-100 text-teal-900 border-teal-300 dark:bg-teal-950 dark:text-teal-300 dark:border-teal-800';
    if (s === 'retried') return 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800';
    if (s === 'dropped') return 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800';
    if (s === 'queued') return 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';
    return 'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-800';
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h1 className="text-xl font-extrabold text-[#0f2a4a] dark:text-white">
              Sent Items &amp; Bounce Recovery Log
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Click <strong>Retry Next Pattern</strong> to test the strict 3-attempt bounce waterfall → auto-drop to LinkedIn-Only fallback.
            </p>
          </div>
          <input
            aria-label="Search sent logs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, role, email..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs md:w-72 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(['all', 'live', 'delivered', 'retried', 'queued', 'dropped'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize ${
                filter === st
                  ? 'bg-[#0f2a4a] text-white dark:bg-[#0d9488]'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
              }`}
            >
              {st === 'dropped' ? 'LinkedIn-Only' : st}
            </button>
          ))}
        </div>
      </section>

      <div className="overflow-x-auto custom-scroll rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full table-auto border-collapse text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
            <tr>
              <th className="px-3 py-3">Company &amp; Role</th>
              <th className="px-3 py-3">Referee</th>
              <th className="px-3 py-3">Work Email</th>
              <th className="px-2 py-3 text-center">Try</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="max-w-[200px] px-3 py-3 align-top">
                  <div className="font-bold text-[#0f2a4a] dark:text-white">{r.company}</div>
                  <div className="text-[11px] text-slate-500">{r.role} {r.reqId && `(${r.reqId})`}</div>
                </td>
                <td className="max-w-[160px] px-3 py-3 align-top">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">{r.insider}</div>
                  <div className="truncate text-[11px] text-slate-500">{r.insiderTitle}</div>
                </td>
                <td className="max-w-[190px] px-3 py-3 align-top">
                  <div className={`break-all font-mono-code text-[11px] ${r.status === 'dropped' ? 'line-through text-rose-600' : 'text-slate-800 dark:text-slate-200'}`}>
                    {r.activeEmail || '—'}
                  </div>
                  <div className="text-[10px] text-slate-500">{r.pattern}</div>
                </td>
                <td className="px-2 py-3 align-top text-center font-mono-code font-bold">
                  {r.attempts}/3
                </td>
                <td className="px-3 py-3 align-top">
                  <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeClass(r.status)}`}>
                    {r.statusNote}
                  </span>
                </td>
                <td className="px-3 py-3 align-top text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSetInspectId(r.id)}
                      className="rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-semibold hover:border-[#0d9488] dark:border-slate-700"
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      disabled={r.status === 'dropped' || !r.activeEmail}
                      onClick={() => onBounceRetry(r.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-40 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                    >
                      <RotateCw className="h-3 w-3" /> Retry
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleLive(r.id)}
                      className="rounded-lg border border-teal-300 bg-teal-50 px-2 py-1 text-[11px] font-bold text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-300"
                    >
                      Live
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${r.company}`}
                      onClick={() => onDelete(r.id)}
                      className="rounded-lg p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No records match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Inspect Modal */}
      {inspected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Inspect outreach record"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-extrabold text-[#0f2a4a] dark:text-white">{inspected.company}</h2>
                <p className="text-xs text-slate-500">{inspected.role} · {inspected.cvFile}</p>
              </div>
              <button type="button" onClick={() => onSetInspectId(null)} aria-label="Close modal" className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>

            {inspected.bouncedEmails.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <strong>Bounce History:</strong> <span className="font-mono-code">{inspected.bouncedEmails.join(', ')}</span>
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-bold text-[#0f2a4a] dark:text-white">Plain-Text Referral Email</span>
                <div className="flex gap-1.5">
                  <a
                    href={buildGmailComposeUrl(inspected, profile)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0d9488] px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    <Mail className="h-3 w-3" /> Open Gmail
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(inspected.emailBody);
                      onNotify('Email copied.', 'ok');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold dark:border-slate-700"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                </div>
              </div>
              <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-sans text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                {inspected.emailBody}
              </pre>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-bold text-[#0f2a4a] dark:text-white">
                  LinkedIn Referral Note ({inspected.linkedinNote.length}/300 chars)
                </span>
                <div className="flex gap-1.5">
                  <a
                    href={resolveLinkedInUrls(inspected.insider, inspected.company, inspected.linkedin).primaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0f2a4a] px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    LinkedIn <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(inspected.linkedinNote);
                      onNotify('LinkedIn note copied.', 'ok');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold dark:border-slate-700"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                {inspected.linkedinNote}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
