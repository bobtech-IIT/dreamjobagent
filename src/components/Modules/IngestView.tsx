import React, { useState } from 'react';
import {
  Search,
  ExternalLink,
  Download,
  CheckCircle2,
  Sparkles,
  Link as LinkIcon,
  FileText,
  UserCheck,
  Mail,
  Plus
} from 'lucide-react';
import type {
  BYOKConfig,
  CandidateProfile,
  LinkedInContact,
  SentRecord
} from '../../types';
import {
  buildTopReferralLeads,
  updateLeadWithRealName,
  leadToCrmContact,
  type ReferralLeadCandidate
} from '../../utils/referralLeadEngine';
import { parseJobUrl, buildPlainTextEmail, buildLinkedInNote } from '../../utils/emailPatterns';
import { exportContactsToXlsx } from '../../utils/excelSync';

interface IngestViewProps {
  profile: CandidateProfile;
  byok: BYOKConfig;
  onAddRecords: (recs: SentRecord[]) => Promise<void>;
  onBulkSaveContacts: (contacts: LinkedInContact[]) => Promise<void>;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
  onInspectRecord: (id: string) => void;
}

export const IngestView: React.FC<IngestViewProps> = ({
  profile,
  onAddRecords,
  onBulkSaveContacts,
  onNotify
}) => {
  const [tab, setTab] = useState<'jd' | 'url'>('jd');
  const [leadCount, setLeadCount] = useState<3 | 5>(5);
  const [company, setCompany] = useState('');
  const [domain, setDomain] = useState('');
  const [role, setRole] = useState('');
  const [reqId, setReqId] = useState('');
  const [jdText, setJdText] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [leads, setLeads] = useState<ReferralLeadCandidate[]>([]);

  const handleFindTopLeads = () => {
    let targetCompany = company.trim();
    let targetDomain = domain.trim();
    let targetRole = role.trim();
    let targetReq = reqId.trim();

    if (tab === 'url') {
      const parsed = parseJobUrl(urlInput);
      if (!parsed) {
        onNotify('Paste a valid https:// job posting URL.', 'warn');
        return;
      }
      targetCompany = parsed.company;
      targetDomain = parsed.domain;
      targetReq = parsed.reqId;
      targetRole = parsed.role || targetRole || 'Target Role';
      setCompany(targetCompany);
      setDomain(targetDomain);
      setReqId(targetReq);
      setRole(targetRole);
    }

    if (!targetCompany || !targetRole) {
      onNotify('Enter Company Name and Target Role.', 'warn');
      return;
    }

    const generated = buildTopReferralLeads({
      company: targetCompany,
      domain: targetDomain || `${targetCompany.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
      role: targetRole,
      reqId: targetReq,
      jdText,
      count: leadCount
    });
    setLeads(generated);
    onNotify(`Found Top ${generated.length} best-fit referral targets at ${targetCompany}.`, 'ok');
  };

  const handleNameEdit = (id: string, realName: string) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? updateLeadWithRealName(l, realName) : l)));
  };

  const handleEmailEdit = (id: string, email: string) => {
    setLeads((prev) =>
      prev.map((l) =>
        l.id === id ? { ...l, workEmail: email, emailStatus: 'Verified' } : l
      )
    );
  };

  const handleExportExcelNow = async () => {
    if (leads.length === 0) return;
    const contacts = leads.map((l) => leadToCrmContact(l, profile.email));
    exportContactsToXlsx(contacts, `OMG_Agent_${leads[0].company.replace(/\s+/g, '_')}_Top${leads.length}_Referrals.xlsx`);
    await onBulkSaveContacts(contacts);

    // Also log into Sent/Bounce Loop tracker so user can run retries later
    const logRecs: SentRecord[] = leads.map((l) => {
      const base: SentRecord = {
        id: `ref-${Date.now()}-${l.rank}`,
        company: l.company,
        domain: l.domain,
        role: l.role,
        reqId: l.reqId,
        insider: l.name,
        insiderTitle: `${l.title} (${l.fitScore}% Fit)`,
        activeEmail: l.workEmail,
        pattern: l.emailPattern,
        attempts: 1,
        status: 'queued',
        statusNote: 'Ready to Reach Out',
        bouncedEmails: [],
        linkedin: l.linkedInSearchUrl,
        mode: 'not_applied',
        track: 'Corporate / Executive',
        cvFile: 'Phase 2: CV Customizer',
        emailBody: '',
        linkedinNote: '',
        source: 'Top 3–5 Lead Engine',
        createdAt: Date.now() - l.rank * 10
      };
      base.emailBody = buildPlainTextEmail(base, profile);
      base.linkedinNote = buildLinkedInNote(base, profile);
      return base;
    });
    await onAddRecords(logRecs);
    onNotify(`Exported Top ${leads.length} referrals to Excel (.xlsx) & saved to CRM.`, 'ok');
  };

  const fillSample = () => {
    setTab('jd');
    setCompany('Databricks');
    setDomain('databricks.com');
    setRole('Director, AI Partner Marketing');
    setReqId('GH-749201');
    setJdText('Lead APAC enterprise partner marketing, cloud alliances, and AI GTM growth.');
  };

  return (
    <div className="space-y-6">
      {/* Input Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-900 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-300">
              Core Workflow · Pre-Apply Referral Discovery
            </span>
            <h1 className="mt-1.5 text-xl font-extrabold text-[#0f2a4a] dark:text-white">
              Find Top 3–5 Best-Fit Employees for a Referral
            </h1>
            <p className="mt-0.5 max-w-2xl text-xs text-slate-600 dark:text-slate-400">
              Don&apos;t guess who to message out of hundreds of employees. Paste a job to pull the <strong>Top 3 or Top 5 best-fit referral leads</strong> with official work email patterns + 1-click LinkedIn links, then export to <strong>Excel</strong> and reach out anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={fillSample}
            className="rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-200"
          >
            Fill Sample Job
          </button>
        </div>

        {/* Tabs & Lead Count */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setTab('jd')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === 'jd'
                  ? 'bg-[#0f2a4a] text-white dark:bg-[#0d9488]'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
              }`}
            >
              <FileText className="h-3.5 w-3.5" /> Paste Job / JD
            </button>
            <button
              type="button"
              onClick={() => setTab('url')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === 'url'
                  ? 'bg-[#0f2a4a] text-white dark:bg-[#0d9488]'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
              }`}
            >
              <LinkIcon className="h-3.5 w-3.5" /> Job URL
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-bold">
            <span className="text-slate-500 dark:text-slate-400">Pick Leads:</span>
            <button
              type="button"
              onClick={() => setLeadCount(3)}
              className={`rounded-lg px-3 py-1 ${leadCount === 3 ? 'bg-[#0d9488] text-white' : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'}`}
            >
              Top 3
            </button>
            <button
              type="button"
              onClick={() => setLeadCount(5)}
              className={`rounded-lg px-3 py-1 ${leadCount === 5 ? 'bg-[#0d9488] text-white' : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'}`}
            >
              Top 5
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {tab === 'jd' ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input aria-label="Company Name" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company Name *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
                <input aria-label="Company Domain" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="Domain (e.g. databricks.com)" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
                <input aria-label="Target Role Title" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Target Role *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
                <input aria-label="Job Req ID" value={reqId} onChange={(e) => setReqId(e.target.value)} placeholder="Job ID (optional)" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
              </div>
              <textarea
                aria-label="Job Description"
                rows={2}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste short JD summary (helps rank the best-fit hiring manager & peers)..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </>
          ) : (
            <input
              aria-label="Job Posting URL"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://boards.greenhouse.io/databricks/jobs/7492011"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          )}

          <button
            type="button"
            onClick={handleFindTopLeads}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#0f766e] transition"
          >
            <Search className="h-4 w-4" /> Find Top {leadCount} Best-Fit Referral Leads
          </button>
        </div>
      </section>

      {/* Results: Ranked Top 3-5 Referral Lead Sheet */}
      {leads.length > 0 && (
        <section className="rounded-2xl border border-teal-200 bg-white p-5 shadow-sm sm:p-6 dark:border-teal-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0f2a4a] dark:text-white">
                <CheckCircle2 className="h-4 w-4 text-[#0d9488]" />
                Top {leads.length} Best-Fit Referrals for {leads[0].company} — {leads[0].role}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Click <strong>Find on LinkedIn</strong> → paste the real employee&apos;s name below → their <strong>official corporate email</strong> updates automatically. Then click <strong>Export Excel Sheet</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportExcelNow}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0f2a4a] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#1a3f6b] dark:bg-[#0d9488]"
            >
              <Download className="h-4 w-4" /> Export Excel (.xlsx) &amp; Save to CRM
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {leads.map((lead) => (
              <div
                key={lead.id}
                className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 lg:grid-cols-12 lg:items-center dark:border-slate-800 dark:bg-slate-950"
              >
                {/* Rank & Fit */}
                <div className="flex items-center gap-3 lg:col-span-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0f2a4a] font-mono-code text-sm font-extrabold text-white dark:bg-[#0d9488]">
                    #{lead.rank}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-[#0f2a4a] dark:text-white">{lead.personaRole}</span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                        {lead.fitScore}% Fit
                      </span>
                    </div>
                    <div className="truncate text-[11px] text-slate-600 dark:text-slate-400">{lead.title}</div>
                  </div>
                </div>

                {/* Employee Name Input (triggers live email pattern calc) */}
                <div className="lg:col-span-3">
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
                    <UserCheck className="h-3 w-3 text-[#0d9488]" /> Employee Name
                  </label>
                  <input
                    type="text"
                    value={lead.name}
                    onChange={(e) => handleNameEdit(lead.id, e.target.value)}
                    placeholder="Type real name from LinkedIn..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <div className="mt-1 text-[10px] text-slate-500">{lead.whyBestFit}</div>
                </div>

                {/* Work Email (Official Pattern Technique) */}
                <div className="lg:col-span-3">
                  <label className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
                    <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3 text-[#0d9488]" /> Work Email</span>
                    <span className="text-teal-700 dark:text-teal-400">{lead.emailPattern}</span>
                  </label>
                  <input
                    type="email"
                    value={lead.workEmail}
                    onChange={(e) => handleEmailEdit(lead.id, e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-code text-[11px] text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <div className="mt-1 text-[10px] text-slate-500">
                    {lead.emailStatus} · Backups: {lead.backupEmails.slice(0, 1).join(', ')}
                  </div>
                </div>

                {/* 1-Click LinkedIn Links */}
                <div className="flex flex-wrap gap-1.5 lg:col-span-3 lg:justify-end">
                  <a
                    href={lead.linkedInSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0f2a4a] px-3 py-2 text-[11px] font-bold text-white hover:bg-[#1a3f6b]"
                  >
                    Find on LinkedIn <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={`mailto:${lead.workEmail}?subject=${encodeURIComponent(`Quick Referral Question — ${lead.role}`)}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[11px] font-bold text-[#0f2a4a] hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Plus className="h-3 w-3" /> Email
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Honest Phase 2 Roadmap Note for CV Customization */}
      <div className="flex flex-col justify-between gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-900/50">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <Sparkles className="h-4 w-4 shrink-0 text-[#0d9488]" />
          <span>
            <strong>Phase 2 Roadmap:</strong> Job-Match CV Customizer (tailor your resume bullets per JD). For now, OMG Agent focuses 100% on finding your <strong>Top 3–5 referral leads</strong> &amp; exporting your ready-to-use Excel sheet.
          </span>
        </div>
        <span className="shrink-0 rounded-full bg-slate-200 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          Coming in Phase 2
        </span>
      </div>
    </div>
  );
};
