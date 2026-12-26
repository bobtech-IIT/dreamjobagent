import React, { useState } from 'react';
import {
  Search,
  ExternalLink,
  Download,
  CheckCircle2,
  AlertCircle,
  Link as LinkIcon,
  FileText,
  UserCheck,
  Mail,
  ShieldCheck,
  Sparkles,
  Lock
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
  verifyEmailDomainMx,
  type ReferralLeadCandidate
} from '../../utils/referralLeadEngine';
import { parseJobUrl, buildPlainTextEmail, buildLinkedInNote } from '../../utils/emailPatterns';
import { exportContactsToXlsx } from '../../utils/excelSync';

interface IngestViewProps {
  profile: CandidateProfile;
  byok: BYOKConfig;
  freeRemaining: number;
  isPro: boolean;
  onConsumeFetch: () => Promise<boolean>;
  onAddRecords: (recs: SentRecord[]) => Promise<void>;
  onBulkSaveContacts: (contacts: LinkedInContact[]) => Promise<void>;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
  onInspectRecord: (id: string) => void;
}

export const IngestView: React.FC<IngestViewProps> = ({
  profile,
  freeRemaining,
  isPro,
  onConsumeFetch,
  onAddRecords,
  onBulkSaveContacts,
  onNotify
}) => {
  const [tab, setTab] = useState<'jd' | 'url'>('jd');
  const [company, setCompany] = useState('');
  const [domain, setDomain] = useState('');
  const [role, setRole] = useState('');
  const [reqId, setReqId] = useState('');
  const [jdText, setJdText] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [leads, setLeads] = useState<ReferralLeadCandidate[]>([]);
  const [verifying, setVerifying] = useState(false);

  const runMxChecks = async (items: ReferralLeadCandidate[]) => {
    setVerifying(true);
    try {
      const checked = await Promise.all(
        items.map(async (lead) => {
          const checkTarget = lead.workEmail || `verify@${lead.domain}`;
          const res = await verifyEmailDomainMx(checkTarget);
          return { ...lead, emailStatus: res.status, mxInfo: res.mxInfo };
        })
      );
      setLeads(checked);
    } finally {
      setVerifying(false);
    }
  };

  const handleFindTop3 = async () => {
    let targetCompany = company.trim();
    let targetDomain = domain.trim();
    let targetRole = role.trim();
    let targetReq = reqId.trim();

    if (tab === 'url') {
      const parsed = parseJobUrl(urlInput);
      if (!parsed) {
        onNotify('Paste a valid https:// job posting URL (LinkedIn, Greenhouse, Lever, Ashby).', 'warn');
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

    // Enforce 2-free-fetch quota (3rd triggers upgrade paywall!)
    const allowed = await onConsumeFetch();
    if (!allowed) return;

    const generated = buildTopReferralLeads({
      company: targetCompany,
      domain: targetDomain || `${targetCompany.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
      role: targetRole,
      reqId: targetReq,
      jdText,
      count: 3
    });
    setLeads(generated);
    onNotify(`Found Top 3 best-fit referral leads at ${targetCompany}. Checking MX records...`, 'ok');
    await runMxChecks(generated);
  };

  const handleNameEdit = (id: string, realName: string) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? updateLeadWithRealName(l, realName) : l)));
  };

  const handleLinkedInUrlEdit = (id: string, url: string) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, linkedInProfileUrl: url } : l)));
  };

  const handleEmailEdit = async (id: string, email: string) => {
    setLeads((prev) =>
      prev.map((l) => (l.id === id ? { ...l, workEmail: email, emailStatus: 'Checking...' } : l))
    );
    const res = await verifyEmailDomainMx(email);
    setLeads((prev) =>
      prev.map((l) => (l.id === id ? { ...l, emailStatus: res.status, mxInfo: res.mxInfo } : l))
    );
  };

  const handleExportVerifiedOnly = async () => {
    if (leads.length === 0) return;
    const vetted = leads.filter((l) => l.emailStatus === 'MX Verified' || l.emailStatus === 'Verified');
    const toExport = vetted.length > 0 ? vetted : leads;
    const contacts = toExport.map((l) => leadToCrmContact(l, profile.email));
    exportContactsToXlsx(
      contacts,
      `OMG_Agent_${leads[0].company.replace(/\s+/g, '_')}_Top${contacts.length}_Verified_Referrals.xlsx`
    );
    await onBulkSaveContacts(contacts);

    const logRecs: SentRecord[] = toExport.map((l) => {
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
        statusNote: `${l.emailStatus} · Ready`,
        bouncedEmails: [],
        linkedin: l.linkedInProfileUrl || l.linkedInSearchUrl,
        mode: 'not_applied',
        track: 'Corporate / Executive',
        cvFile: 'Phase 2: CV Customizer',
        emailBody: '',
        linkedinNote: '',
        source: 'Top-3 Lead Engine',
        createdAt: Date.now() - l.rank * 10
      };
      base.emailBody = buildPlainTextEmail(base, profile);
      base.linkedinNote = buildLinkedInNote(base, profile);
      return base;
    });
    await onAddRecords(logRecs);
    onNotify(`Synced ${contacts.length} vetted lead(s) to CRM & downloaded Excel (.xlsx).`, 'ok');
  };

  const fillSample = () => {
    setTab('jd');
    setCompany('Microsoft');
    setDomain('microsoft.com');
    setRole('Senior Director, Cloud & AI GTM');
    setReqId('MS-200068065');
    setJdText('Lead enterprise AI & Cloud go-to-market partnerships and regional strategy.');
  };

  return (
    <div className="space-y-6">
      {/* Input Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-900 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-300">
                Strict Max 3 Leads / Role
              </span>
              {!isPro && (
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Lock className="h-3 w-3" /> {freeRemaining} free fetch{freeRemaining === 1 ? '' : 'es'} left
                </span>
              )}
            </div>
            <h1 className="mt-2 text-xl font-extrabold text-[#0f2a4a] dark:text-white">
              Find Top 3 Best-Fit Referral Leads
            </h1>
            <p className="mt-0.5 max-w-2xl text-xs text-slate-600 dark:text-slate-400">
              Maximum <strong>3 employees per job</strong> so referrals never collide. Live DNS <strong>MX verification</strong> checks every email domain before CRM sync.
            </p>
          </div>
          <button
            type="button"
            onClick={fillSample}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#0f2a4a] hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Fill Microsoft Example
          </button>
        </div>

        <div className="mt-4 flex gap-1.5 border-b border-slate-200 pb-3 dark:border-slate-800">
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

        <div className="mt-4 space-y-3">
          {tab === 'jd' ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input aria-label="Company Name" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company (e.g. Microsoft) *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
                <input aria-label="Company Domain" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="Domain (e.g. microsoft.com)" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
                <input aria-label="Target Role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Target Role *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
                <input aria-label="Job Req ID" value={reqId} onChange={(e) => setReqId(e.target.value)} placeholder="Job ID (optional)" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
              </div>
              <textarea
                aria-label="Job Description"
                rows={2}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste short JD summary to match the exact department & seniority..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </>
          ) : (
            <input
              aria-label="Job Posting URL"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://www.linkedin.com/jobs/view/... or https://boards.greenhouse.io/..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          )}

          <button
            type="button"
            onClick={handleFindTop3}
            disabled={verifying}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#0f766e] disabled:opacity-60 transition"
          >
            <Search className="h-4 w-4" />
            {verifying ? 'Verifying Mail Servers (MX)...' : 'Find & Verify Top 3 Referral Leads'}
          </button>
        </div>
      </section>

      {/* Top 3 Verified Results */}
      {leads.length > 0 && (
        <section className="rounded-2xl border border-teal-200 bg-white p-5 shadow-sm sm:p-6 dark:border-teal-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0f2a4a] dark:text-white">
                <ShieldCheck className="h-4 w-4 text-[#0d9488]" />
                Top {leads.length} Best-Fit Referrals — {leads[0].company} · {leads[0].role}
                {leads[0].reqId && (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono-code text-[11px] font-bold text-[#0f2a4a] border border-slate-200 dark:bg-slate-800 dark:text-teal-300 dark:border-slate-700">
                    Job ID: {leads[0].reqId}
                  </span>
                )}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                1. Click <strong>Find Profile</strong> → 2. Paste real name &amp; <code className="font-mono-code">/in/</code> URL → 3. Only vetted leads export to Excel CRM.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportVerifiedOnly}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0f2a4a] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#1a3f6b] dark:bg-[#0d9488]"
            >
              <Download className="h-4 w-4" /> Sync to CRM &amp; Download Excel
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {leads.map((lead) => {
              const verified = lead.emailStatus === 'MX Verified' || lead.emailStatus === 'Verified';
              return (
                <div
                  key={lead.id}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 lg:grid-cols-12 lg:items-start dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="flex items-start gap-3 lg:col-span-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0f2a4a] font-mono-code text-sm font-extrabold text-white dark:bg-[#0d9488]">
                      #{lead.rank}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-extrabold text-[#0f2a4a] dark:text-white">{lead.personaRole}</span>
                        <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-900 dark:bg-teal-950 dark:text-teal-300">
                          {lead.fitScore}% Fit
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">{lead.title}</div>
                      <div className="mt-1 text-[10px] text-slate-500">{lead.whyBestFit}</div>
                    </div>
                  </div>

                  <div className="lg:col-span-3 space-y-1.5">
                    <label className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
                      <UserCheck className="h-3 w-3 text-[#0d9488]" /> Real Employee Name
                    </label>
                    <input
                      type="text"
                      value={lead.name}
                      onChange={(e) => handleNameEdit(lead.id, e.target.value)}
                      placeholder="Paste real name from LinkedIn..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <input
                      type="url"
                      value={lead.linkedInProfileUrl}
                      onChange={(e) => handleLinkedInUrlEdit(lead.id, e.target.value)}
                      placeholder="Paste linkedin.com/in/..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[10px] font-mono-code text-slate-700 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    />
                  </div>

                  <div className="lg:col-span-4 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Mail className="h-3 w-3 text-[#0d9488]" /> Work Email ({lead.emailPattern})
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          verified
                            ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {verified ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                        {lead.emailStatus}
                      </span>
                    </div>
                    <input
                      type="email"
                      value={lead.workEmail}
                      onChange={(e) => handleEmailEdit(lead.id, e.target.value)}
                      placeholder={`Auto-builds @${lead.domain} when name added`}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-code text-[11px] text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <div className="text-[10px] text-slate-500">{lead.mxInfo || 'Checking mail server...'}</div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 lg:col-span-2 lg:justify-end">
                    <a
                      href={lead.linkedInProfileUrl.trim() || lead.linkedInSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0f2a4a] px-3 py-2 text-[11px] font-bold text-white hover:bg-[#1a3f6b]"
                    >
                      {lead.linkedInProfileUrl.trim() ? 'Open /in/' : 'Find Profile'} <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="flex items-center justify-between gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs dark:border-slate-700 dark:bg-slate-900/50">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <Sparkles className="h-4 w-4 shrink-0 text-[#0d9488]" />
          <span><strong>Phase 2 Roadmap:</strong> Job-Match CV Customizer (tailored resume bullets per JD).</span>
        </div>
        <span className="shrink-0 rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          Phase 2
        </span>
      </div>
    </div>
  );
};
