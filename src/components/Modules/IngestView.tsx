import React, { useState } from 'react';
import {
  Search,
  ExternalLink,
  Download,
  CheckCircle2,
  AlertCircle,
  Link as LinkIcon,
  FileText,
  Copy,
  ShieldCheck,
  Sparkles,
  Lock,
  Loader2,
  Mail,
  KeyRound
} from 'lucide-react';
import * as XLSX from 'xlsx';
import type {
  BYOKConfig,
  CandidateProfile,
  LinkedInContact,
  SentRecord
} from '../../types';
import {
  buildTopReferralLeads,
  updateLeadWithRealName,
  verifyEmailDomainMx,
  type ReferralLeadCandidate
} from '../../utils/referralLeadEngine';
import {
  parseJobUrl,
  buildCorporateEmailPatterns,
  buildPlainTextEmail,
  buildLinkedInNote
} from '../../utils/emailPatterns';
import { getAdapter, formatFriendlyAiError } from '../../ai/adapters';
import { decryptApiKey } from '../../security/keyVault';
import { PROVIDER_CATALOG } from '../../ai/catalog';
import { RecruiterQaKit } from './RecruiterQaKit';

const JOB_BOARD_LINKS = [
  { name: 'LinkedIn', url: 'https://www.linkedin.com/jobs/' },
  { name: 'Naukri', url: 'https://www.naukri.com/' },
  { name: 'Instahyre', url: 'https://www.instahyre.com/' },
  { name: 'Wellfound', url: 'https://wellfound.com/jobs' },
  { name: 'Indeed', url: 'https://in.indeed.com/' },
  { name: 'Glassdoor', url: 'https://www.glassdoor.co.in/Job/' },
  { name: 'Hirist', url: 'https://www.hirist.tech/' },
  { name: 'Cutshort', url: 'https://cutshort.io/jobs' },
  { name: 'Apple Jobs', url: 'https://jobs.apple.com/' },
  { name: 'Microsoft Careers', url: 'https://careers.microsoft.com/' }
];

interface SandboxRow extends ReferralLeadCandidate {
  referenceRequest: string;
  finalRequest: string;
  referenceReceived: 'Y' | 'N';
  confirmed: boolean;
}

interface IngestViewProps {
  profile: CandidateProfile;
  byok: BYOKConfig;
  freeRemaining: number;
  isPro: boolean;
  onConsumeFetch: () => Promise<boolean>;
  onAddRecords: (recs: SentRecord[]) => Promise<void>;
  onBulkSaveContacts: (contacts: LinkedInContact[]) => Promise<void>;
  onOpenSettings: () => void;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
  onInspectRecord: (id: string) => void;
}

function buildMessages(
  name: string,
  company: string,
  role: string,
  reqId: string,
  designation: string,
  candidateEmail: string
) {
  const cleanName = (name || '').trim();
  const first = cleanName ? cleanName.split(/\s+/)[0] : '[Name]';
  const reqPart = reqId ? ` (Job ID: ${reqId})` : '';
  const referenceRequest = `Hi ${first} — noticed your work as ${designation} at ${company}. Before applying for ${role}${reqPart}, quick gut-check: what is the #1 priority for this role right now?`;
  const finalRequest = `Thanks ${first}! If you're comfortable referring me: Role: ${role}${reqPart} | Email: ${candidateEmail}. Happy to share my 1-page CV right over so it takes 15 seconds.`;
  return { referenceRequest, finalRequest };
}

export const IngestView: React.FC<IngestViewProps> = ({
  profile,
  byok,
  freeRemaining,
  isPro,
  onConsumeFetch,
  onAddRecords,
  onBulkSaveContacts,
  onOpenSettings,
  onNotify
}) => {
  const [tab, setTab] = useState<'jd' | 'url'>('url');
  const [company, setCompany] = useState('');
  const [domain, setDomain] = useState('');
  const [role, setRole] = useState('');
  const [reqId, setReqId] = useState('');
  const [jdText, setJdText] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [rows, setRows] = useState<SandboxRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [aiUsedLabel, setAiUsedLabel] = useState<string>('');

  const switchTab = (next: 'jd' | 'url') => {
    setTab(next);
    if (next === 'jd') {
      // Clear stale URL-derived fields if user switches to paste a different JD
      setCompany('');
      setDomain('');
      setRole('');
      setReqId('');
    }
  };

  const handleFindTop3 = async () => {
    let targetCompany = '';
    let targetDomain = '';
    let targetRole = '';
    let targetReq = '';

    if (tab === 'url') {
      const parsed = parseJobUrl(urlInput);
      if (!parsed) {
        onNotify('Paste a valid https:// job posting URL (Apple, LinkedIn, Greenhouse, Lever, Ashby).', 'warn');
        return;
      }
      targetCompany = parsed.company;
      targetDomain = parsed.domain;
      targetReq = parsed.reqId;
      targetRole = parsed.role || 'Target Role';
    } else {
      targetCompany = company.trim();
      targetDomain = domain.trim();
      targetRole = role.trim();
      targetReq = reqId.trim();
      if (!targetCompany || !targetRole) {
        onNotify('Enter Company Name and Target Role.', 'warn');
        return;
      }
    }

    const allowed = await onConsumeFetch();
    if (!allowed) return;

    setLoading(true);
    setAiUsedLabel('');
    const finalDomain =
      targetDomain || `${targetCompany.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;

    const baseLeads = buildTopReferralLeads({
      company: targetCompany,
      domain: finalDomain,
      role: targetRole,
      reqId: targetReq,
      jdText: tab === 'jd' ? jdText : '',
      count: 3
    });

    let aiSuggestions: Array<{
      category?: string;
      name?: string;
      designation?: string;
      whyBestFit?: string;
      linkedinUrl?: string;
    }> = [];

    if (byok.provider !== 'demo') {
      try {
        const adapter = getAdapter(byok.provider);
        let apiKey = '';
        if (byok.encryptedKeyCipher && byok.encryptedKeyIv && byok.encryptedKeySalt) {
          apiKey = await decryptApiKey({
            cipher: byok.encryptedKeyCipher,
            iv: byok.encryptedKeyIv,
            salt: byok.encryptedKeySalt,
            usesPassphrase: Boolean(byok.usesPassphrase)
          });
        }

        if (!adapter.requiresKey || apiKey) {
          const prompt = `You are a precision executive referral researcher.
Given this role:
- Company: ${targetCompany} (${finalDomain})
- Role: ${targetRole}
- Job ID: ${targetReq || 'N/A'}
- Context: ${(tab === 'jd' ? jdText : urlInput).slice(0, 600)}

Return ONLY valid JSON with key "leads" containing an array of EXACTLY 3 objects — 1 for each category:
1) category: "Hiring Manager"
2) category: "Functional Peer"
3) category: "Director / Lead"

For each object include:
- category (exact string above)
- name (full name of a real public leader/employee associated with this team at ${targetCompany} if known; otherwise empty string "")
- designation (exact realistic title at ${targetCompany})
- whyBestFit (1 crisp line under 16 words)
- linkedinUrl (exact https://www.linkedin.com/in/... URL only if confident; otherwise empty string "")

Do NOT invent fake placeholder names like "John Doe" or "Hiring Manager".`;

          const raw = await adapter.generateCompletion(
            prompt,
            apiKey,
            {
              modelId: byok.modelId || PROVIDER_CATALOG[byok.provider].defaultModelId,
              temperature: 0.2,
              maxTokens: 700,
              jsonMode: true
            },
            byok.customBaseUrl || PROVIDER_CATALOG[byok.provider].defaultBaseUrl,
            byok.corsProxyConsent ? byok.corsProxyUrl : undefined
          );

          const jsonText = raw.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
          const parsed = JSON.parse(jsonText) as { leads?: typeof aiSuggestions };
          if (Array.isArray(parsed.leads) && parsed.leads.length > 0) {
            aiSuggestions = parsed.leads;
            setAiUsedLabel(`Powered by ${PROVIDER_CATALOG[byok.provider].shortName}`);
          }
        }
      } catch (err) {
        onNotify(formatFriendlyAiError(err, PROVIDER_CATALOG[byok.provider].shortName), 'warn');
      }
    }

    const merged: SandboxRow[] = baseLeads.map((lead, idx) => {
      const s =
        aiSuggestions.find((x) => (x.category || '').toLowerCase() === lead.personaRole.toLowerCase()) ||
        aiSuggestions[idx];

      const suggestedName = (s?.name || '').trim();
      const designation = (s?.designation || lead.title).trim();
      const whyBestFit = (s?.whyBestFit || lead.whyBestFit).trim();
      const patterns = suggestedName ? buildCorporateEmailPatterns(suggestedName, finalDomain) : [];
      const workEmail = patterns[0]?.email || '';

      const cleanDesignation = designation
        .replace(new RegExp(`\\b${targetCompany.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'ig'), '')
        .replace(/\s+/g, ' ')
        .trim();
      const searchTerms = suggestedName
        ? `${suggestedName} ${targetCompany}`
        : `${targetCompany} ${cleanDesignation || lead.personaRole}`.trim();
      const linkedInSearchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(searchTerms)}`;
      const linkedInProfileUrl =
        s?.linkedinUrl && /^https?:\/\/(www\.)?linkedin\.com\/in\//i.test(s.linkedinUrl.trim())
          ? s.linkedinUrl.trim()
          : '';

      const msgs = buildMessages(
        suggestedName,
        targetCompany,
        targetRole,
        targetReq,
        designation,
        profile.email
      );

      return {
        ...lead,
        name: suggestedName,
        title: designation,
        whyBestFit,
        workEmail,
        emailPattern: patterns[0]?.pattern || 'first.last',
        backupEmails: patterns.slice(1, 3).map((p) => p.email),
        linkedInSearchUrl,
        linkedInProfileUrl,
        emailStatus: 'Checking...',
        referenceRequest: msgs.referenceRequest,
        finalRequest: msgs.finalRequest,
        referenceReceived: 'N',
        confirmed: true
      };
    });

    setRows(merged);

    // Live DNS-over-HTTPS MX check — honest status!
    const checked = await Promise.all(
      merged.map(async (r) => {
        const res = await verifyEmailDomainMx(r.workEmail || `verify@${r.domain}`);
        const honestStatus: ReferralLeadCandidate['emailStatus'] =
          res.status === 'MX Verified'
            ? r.workEmail.trim()
              ? 'MX Verified'
              : 'Domain MX Active'
            : 'Unverified';
        return { ...r, emailStatus: honestStatus, mxInfo: res.mxInfo };
      })
    );
    setRows(checked);
    setLoading(false);
    onNotify(
      aiSuggestions.length > 0
        ? `Generated 3 AI-ranked leads for ${targetCompany} · ${targetRole}.`
        : `Ready: 3 best-fit referral slots created for ${targetCompany} · ${targetRole}.`,
      'ok'
    );
  };

  const updateRow = (id: string, patch: Partial<SandboxRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleNameChange = (id: string, realName: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const clean = realName.trim();
        if (!clean) {
          const msgs = buildMessages('', r.company, r.role, r.reqId, r.title, profile.email);
          return {
            ...r,
            name: '',
            workEmail: '',
            emailStatus: r.mxInfo?.includes('active') ? 'Domain MX Active' : 'Unverified',
            referenceRequest: msgs.referenceRequest,
            finalRequest: msgs.finalRequest
          };
        }
        const updated = updateLeadWithRealName(r, realName);
        const msgs = buildMessages(clean, r.company, r.role, r.reqId, r.title, profile.email);
        return {
          ...r,
          ...updated,
          emailStatus: r.mxInfo?.includes('active') ? 'MX Verified' : r.emailStatus,
          referenceRequest: msgs.referenceRequest,
          finalRequest: msgs.finalRequest
        };
      })
    );
  };

  const handleConfirmSaveAndExport = async () => {
    const selected = rows.filter((r) => r.confirmed);
    const valid = selected.filter((r) => r.name.trim().length > 0 && r.workEmail.trim().length > 0);
    if (valid.length === 0) {
      onNotify(
        'Enter at least 1 real Referee Name & Email before exporting — empty placeholder rows are never saved to CRM.',
        'warn'
      );
      return;
    }

    const headers = [
      'Company',
      'Referee Name',
      'Designation',
      'Email',
      'LinkedIn URL',
      'Reference Request',
      'Final Request',
      'Reference Received (Y/N)'
    ];
    const dataRows = valid.map((r) => [
      r.company,
      r.name,
      r.title,
      r.workEmail,
      r.linkedInProfileUrl.trim() || r.linkedInSearchUrl,
      r.referenceRequest,
      r.finalRequest,
      r.referenceReceived
    ]);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
    XLSX.utils.book_append_sheet(wb, ws, 'Verified_Referrals');
    const safeComp = valid[0].company.replace(/[^a-zA-Z0-9]+/g, '_');
    XLSX.writeFile(wb, `OMG_Agent_${safeComp}_Top${valid.length}_Referrals.xlsx`);

    const contacts: LinkedInContact[] = valid.map((r) => ({
      id: `crm-${Date.now()}-${r.rank}`,
      company: r.company,
      name: r.name,
      title: `${r.title} (${r.personaRole})`,
      location: 'Verified via Sandbox',
      mutuals: 0,
      status: 'Top Shortlist',
      role: `${r.role}${r.reqId ? ` (${r.reqId})` : ''}`,
      asked: r.referenceReceived === 'Y' ? 'Yes' : 'No',
      msgA: r.referenceRequest,
      msgB: r.finalRequest,
      email: r.workEmail,
      jobLink: tab === 'url' ? urlInput.trim() : '',
      profileUrl: r.linkedInProfileUrl.trim() || r.linkedInSearchUrl,
      response: `${r.emailStatus} · Ref Received: ${r.referenceReceived}`
    }));
    await onBulkSaveContacts(contacts);

    const logRecs: SentRecord[] = valid.map((r) => {
      const base: SentRecord = {
        id: `ref-${Date.now()}-${r.rank}`,
        company: r.company,
        domain: r.domain,
        role: r.role,
        reqId: r.reqId,
        insider: r.name,
        insiderTitle: r.title,
        activeEmail: r.workEmail,
        pattern: r.emailPattern,
        attempts: 1,
        status: 'queued',
        statusNote: `${r.emailStatus} · Confirmed`,
        bouncedEmails: [],
        linkedin: r.linkedInProfileUrl.trim() || r.linkedInSearchUrl,
        mode: 'not_applied',
        track: 'Corporate / Executive',
        cvFile: profile.execCvName,
        emailBody: '',
        linkedinNote: '',
        source: aiUsedLabel || 'Sandbox Verified',
        createdAt: Date.now() - r.rank * 10
      };
      base.emailBody = buildPlainTextEmail(base, profile);
      base.linkedinNote = buildLinkedInNote(base, profile);
      return base;
    });
    await onAddRecords(logRecs);

    const skipped = selected.length - valid.length;
    onNotify(
      skipped > 0
        ? `Saved & exported ${valid.length} verified referee(s) (${skipped} blank row(s) skipped).`
        : `Saved ${valid.length} confirmed referee(s) to CRM & downloaded Excel!`,
      'ok'
    );
  };

  return (
    <div className="space-y-6">
      {/* Prompt to connect API key when in local mode */}
      {byok.provider === 'demo' && (
        <div className="flex flex-col justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-xs sm:flex-row sm:items-center dark:border-teal-800 dark:bg-teal-950/40">
          <div className="flex items-center gap-2 text-[#0f2a4a] dark:text-teal-200">
            <KeyRound className="h-4 w-4 shrink-0 text-[#0d9488]" />
            <span>
              <strong>Add a free API key</strong> (Gemini or Groq) to auto-suggest referee titles and draft messages.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="shrink-0 rounded-lg bg-[#0f2a4a] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#1a3f6b] dark:bg-[#0d9488]"
          >
            Add API Key
          </button>
        </div>
      )}

      {/* Input Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-900 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-300">
                1 Name Per Category · Max 3 Total
              </span>
              {!isPro && (
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Lock className="h-3 w-3" /> {freeRemaining} free fetch{freeRemaining === 1 ? '' : 'es'} left
                </span>
              )}
            </div>
            <h1 className="mt-2 text-xl font-extrabold text-[#0f2a4a] dark:text-white">
              Find Top 3 Referral Contacts
            </h1>
            <p className="mt-0.5 max-w-2xl text-xs text-slate-600 dark:text-slate-400">
              Identifies 1 contact per role (Hiring Manager, Functional Peer, Director). Verify on LinkedIn, confirm, and export to Excel.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setTab('url');
              setUrlInput('https://jobs.apple.com/en-us/details/200680912-1936/apple-tv-lead-india?board=17682');
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#0f2a4a] hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Fill Apple Example
          </button>
        </div>

        <div className="mt-4 flex gap-1.5 border-b border-slate-200 pb-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => switchTab('url')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'url'
                ? 'bg-[#0f2a4a] text-white dark:bg-[#0d9488]'
                : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
            }`}
          >
            <LinkIcon className="h-3.5 w-3.5" /> Job URL
          </button>
          <button
            type="button"
            onClick={() => switchTab('jd')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              tab === 'jd'
                ? 'bg-[#0f2a4a] text-white dark:bg-[#0d9488]'
                : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
            }`}
          >
            <FileText className="h-3.5 w-3.5" /> Paste Job / JD
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {tab === 'url' ? (
            <div className="space-y-2.5">
              <input
                aria-label="Job Posting URL"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://jobs.apple.com/en-us/details/200680912-1936/apple-tv-lead-india"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Open board:
                </span>
                {JOB_BOARD_LINKS.map((b) => (
                  <a
                    key={b.name}
                    href={b.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 hover:border-[#0d9488] hover:text-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {b.name}
                    <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          ) : (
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
                placeholder="Paste short JD summary..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </>
          )}

          <button
            type="button"
            onClick={handleFindTop3}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#0f766e] disabled:opacity-60 transition"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {loading ? 'Analyzing Role...' : 'Find Top 3 Referees'}
          </button>
        </div>
      </section>

      {/* Zero-Clipping Sandbox Review Cards (All 8 Exact Fields Visible at Every Screen Width!) */}
      {rows.length > 0 && (
        <section className="space-y-4 rounded-2xl border border-teal-200 bg-white p-5 shadow-sm sm:p-6 dark:border-teal-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
            <div>
              <h2 className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-[#0f2a4a] dark:text-white">
                <ShieldCheck className="h-4 w-4 text-[#0d9488]" />
                Sandbox Review — {rows[0].company} · {rows[0].role}
                {rows[0].reqId && (
                  <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono-code text-[11px] font-bold text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-800 dark:text-teal-300">
                    Job ID: {rows[0].reqId}
                  </span>
                )}
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                {aiUsedLabel ? `${aiUsedLabel} · ` : ''}Verify each person on LinkedIn, paste their real name to auto-build their work email, then click <strong>Confirm, Save &amp; Download Excel</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleConfirmSaveAndExport}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0f2a4a] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#1a3f6b] dark:bg-[#0d9488]"
            >
              <Download className="h-4 w-4" /> Confirm, Save &amp; Download Excel
            </button>
          </div>

          <div className="space-y-4">
            {rows.map((r) => {
              const isEmailVerified = r.emailStatus === 'MX Verified' || r.emailStatus === 'Verified';
              const isDomainOnly = r.emailStatus === 'Domain MX Active';
              const gmailHref = r.workEmail.trim()
                ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(r.workEmail)}&su=${encodeURIComponent(`${r.role}${r.reqId ? ` (${r.reqId})` : ''} — Referral Inquiry`)}&body=${encodeURIComponent(r.finalRequest)}`
                : '';

              return (
                <div
                  key={r.id}
                  className={`rounded-xl border p-4 transition ${
                    r.confirmed
                      ? 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/70'
                      : 'border-slate-200/60 bg-slate-50/30 opacity-60 dark:border-slate-800/60'
                  }`}
                >
                  {/* Row 1: Identity, Designation, Email, LinkedIn, Received Toggle */}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-start">
                    <div className="flex items-start gap-2.5 md:col-span-3">
                      <input
                        type="checkbox"
                        aria-label={`Confirm ${r.personaRole}`}
                        checked={r.confirmed}
                        onChange={(e) => updateRow(r.id, { confirmed: e.target.checked })}
                        className="mt-1 h-4 w-4 shrink-0 accent-[#0d9488]"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-xs text-[#0f2a4a] dark:text-white">
                            #{r.rank} {r.company}
                          </span>
                          <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold text-teal-900 dark:bg-teal-950 dark:text-teal-300">
                            {r.personaRole}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500">{r.whyBestFit}</p>
                      </div>
                    </div>

                    <div className="md:col-span-3 space-y-1.5">
                      <label className="block text-[10px] font-bold uppercase text-slate-500">
                        Referee Name &amp; Designation
                      </label>
                      <input
                        type="text"
                        aria-label={`Referee name for ${r.personaRole}`}
                        value={r.name}
                        onChange={(e) => handleNameChange(r.id, e.target.value)}
                        placeholder="Paste real name from LinkedIn..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        aria-label={`Designation for ${r.personaRole}`}
                        value={r.title}
                        onChange={(e) => updateRow(r.id, { title: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] text-slate-700 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      />
                    </div>

                    <div className="md:col-span-3 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                        <span className="text-slate-500">Email</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            isEmailVerified
                              ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300'
                              : isDomainOnly
                                ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {isEmailVerified ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                          {r.emailStatus}
                        </span>
                      </div>
                      <input
                        type="email"
                        aria-label={`Email for ${r.personaRole}`}
                        value={r.workEmail}
                        onChange={(e) => updateRow(r.id, { workEmail: e.target.value })}
                        placeholder={`Auto-builds @${r.domain} when name added`}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-code text-[11px] text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <input
                        type="url"
                        aria-label={`LinkedIn profile URL for ${r.personaRole}`}
                        value={r.linkedInProfileUrl}
                        onChange={(e) => updateRow(r.id, { linkedInProfileUrl: e.target.value })}
                        placeholder="Paste exact linkedin.com/in/..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono-code text-[10px] text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 md:col-span-3 md:justify-end">
                      <a
                        href={r.linkedInProfileUrl.trim() || r.linkedInSearchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0f2a4a] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#1a3f6b]"
                      >
                        {r.linkedInProfileUrl.trim() ? 'Open /in/' : 'Search LinkedIn'} <ExternalLink className="h-3 w-3" />
                      </a>
                      {gmailHref && (
                        <a
                          href={gmailHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0d9488] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#0f766e]"
                        >
                          <Mail className="h-3 w-3" /> Gmail
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          updateRow(r.id, { referenceReceived: r.referenceReceived === 'Y' ? 'N' : 'Y' })
                        }
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                          r.referenceReceived === 'Y'
                            ? 'border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        Ref Recvd: {r.referenceReceived}
                      </button>
                    </div>
                  </div>

                  {/* Row 2: Reference Request & Final Request (Full Width, Zero Clipping) */}
                  <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-3 md:grid-cols-2 dark:border-slate-800">
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
                        <span>Reference Request (Message A)</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(r.referenceRequest);
                            onNotify('Reference Request copied.', 'ok');
                          }}
                          className="inline-flex items-center gap-1 text-[#0d9488] hover:underline"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={r.referenceRequest}
                        onChange={(e) => updateRow(r.id, { referenceRequest: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs text-slate-800 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
                        <span>Final Request (Message B)</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(r.finalRequest);
                            onNotify('Final Request copied.', 'ok');
                          }}
                          className="inline-flex items-center gap-1 text-[#0d9488] hover:underline"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={r.finalRequest}
                        onChange={(e) => updateRow(r.id, { finalRequest: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs text-slate-800 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <RecruiterQaKit company={company} role={role} onNotify={onNotify} />

      <div className="flex items-center justify-between gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs dark:border-slate-700 dark:bg-slate-900/50">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <Sparkles className="h-4 w-4 shrink-0 text-[#0d9488]" />
          <span><strong>Next Release:</strong> Job-Match CV Customizer (included in v1.x Lifetime).</span>
        </div>
        <span className="shrink-0 rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          Phase 2
        </span>
      </div>
    </div>
  );
};
