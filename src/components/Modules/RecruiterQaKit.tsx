import React, { useEffect, useState } from 'react';
import { MessageSquareText, Copy, Check, ChevronDown } from 'lucide-react';
import { getKv, setKv } from '../../db/database';

interface RecruiterQaProfile {
  noticePeriod: string;
  expectedCtc: string;
  location: string;
  experience: string;
}

const DEFAULT_QA: RecruiterQaProfile = {
  noticePeriod: '30 days (negotiable)',
  expectedCtc: 'Open to role-aligned market band',
  location: 'Bengaluru / Hybrid or Remote',
  experience: '8+ years'
};

interface RecruiterQaKitProps {
  company: string;
  role: string;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
}

/**
 * Local-first Recruiter Q&A & 48-Hr Follow-Up Kit.
 * Stores notice period, CTC band, relocation, and experience in IndexedDB
 * so candidates can answer recruiter replies in one click without handing over Gmail OAuth.
 */
export const RecruiterQaKit: React.FC<RecruiterQaKitProps> = ({ company, role, onNotify }) => {
  const [open, setOpen] = useState(false);
  const [qa, setQa] = useState<RecruiterQaProfile>(DEFAULT_QA);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    void getKv<RecruiterQaProfile>('recruiter_qa_profile', DEFAULT_QA).then((saved) => {
      if (saved) setQa(saved);
    });
  }, []);

  const updateField = (field: keyof RecruiterQaProfile, value: string) => {
    const next = { ...qa, [field]: value };
    setQa(next);
    void setKv('recruiter_qa_profile', next);
  };

  const targetCompany = company.trim() || '[Company]';
  const targetRole = role.trim() || '[Role]';

  const snippets = [
    {
      id: 'notice',
      label: 'Notice Period Reply',
      text: `Hi — my current notice period is ${qa.noticePeriod}, and I have ${qa.experience} of relevant experience. Happy to align joining dates if we move forward for ${targetRole} at ${targetCompany}.`
    },
    {
      id: 'ctc',
      label: 'CTC Expectation Reply',
      text: `Thanks for asking. My compensation expectation is ${qa.expectedCtc}, and I am primarily focused on role scope and team fit for ${targetRole} at ${targetCompany}.`
    },
    {
      id: 'relocation',
      label: 'Location & Relocation',
      text: `I am based in ${qa.location} and comfortable with hybrid/relocation expectations for the ${targetCompany} team.`
    },
    {
      id: 'followup',
      label: '48-Hr Follow-Up Note',
      text: `Hi — circling back briefly on ${targetRole} at ${targetCompany}. Still very keen on the team; happy to share a 1-page summary if helpful.`
    }
  ];

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    onNotify('Reply copied to clipboard.', 'ok');
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-[#0d9488] dark:bg-teal-950/60 dark:text-teal-300">
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#0f2a4a] dark:text-white">
              Recruiter Q&amp;A &amp; 48-Hr Follow-Up Kit
            </h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              One-click answers for notice period, CTC, relocation, and follow-ups — saved locally.
            </p>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="border-t border-slate-200 px-5 py-4 space-y-4 dark:border-slate-800">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
              Notice Period
              <input
                value={qa.noticePeriod}
                onChange={(e) => updateField('noticePeriod', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </label>
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
              Expected CTC
              <input
                value={qa.expectedCtc}
                onChange={(e) => updateField('expectedCtc', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </label>
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
              Location / Relocation
              <input
                value={qa.location}
                onChange={(e) => updateField('location', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </label>
            <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
              Experience
              <input
                value={qa.experience}
                onChange={(e) => updateField('experience', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </label>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {snippets.map((s) => (
              <div
                key={s.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-[#0f2a4a] dark:text-teal-300">
                    {s.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(s.id, s.text)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:border-[#0d9488] hover:text-[#0d9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {copiedId === s.id ? (
                      <>
                        <Check className="h-3 w-3 text-[#0d9488]" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {s.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
