import React, { useState, useRef } from 'react';
import { Play, UploadCloud, Link as LinkIcon, FileText, Pause, CheckCircle2 } from 'lucide-react';
import type {
  ApplicationMode,
  BYOKConfig,
  CandidateProfile,
  CareerTrack,
  SentRecord
} from '../../types';
import {
  buildCorporateEmailPatterns,
  buildPlainTextEmail,
  buildLinkedInNote,
  parseJobUrl
} from '../../utils/emailPatterns';
import { getAdapter, formatFriendlyAiError } from '../../ai/adapters';
import { RateLimitQueue, type QueueProgress } from '../../ai/rateLimitQueue';
import { decryptApiKey } from '../../security/keyVault';
import { PROVIDER_CATALOG } from '../../ai/catalog';
import { parseContactsFromArrayBuffer } from '../../utils/excelSync';

interface IngestViewProps {
  profile: CandidateProfile;
  byok: BYOKConfig;
  onAddRecords: (recs: SentRecord[]) => Promise<void>;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
  onInspectRecord: (id: string) => void;
}

export const IngestView: React.FC<IngestViewProps> = ({
  profile,
  byok,
  onAddRecords,
  onNotify,
  onInspectRecord
}) => {
  const [tab, setTab] = useState<'jd' | 'url' | 'csv'>('jd');
  const [mode, setMode] = useState<ApplicationMode>('not_applied');
  const [track, setTrack] = useState<CareerTrack>('Corporate / Executive');

  const [company, setCompany] = useState('');
  const [domain, setDomain] = useState('');
  const [role, setRole] = useState('');
  const [reqId, setReqId] = useState('');
  const [insider, setInsider] = useState('');
  const [insiderTitle, setInsiderTitle] = useState('');
  const [jdText, setJdText] = useState('');
  const [urlInput, setUrlInput] = useState('');

  const [activeStage, setActiveStage] = useState(0);
  const [stageMsg, setStageMsg] = useState('Ready — enter a job, URL, or bulk CSV/XLSX.');
  const [latestId, setLatestId] = useState<string | null>(null);
  const [bulkProgress, setBulkProgress] = useState<QueueProgress | null>(null);
  const queueRef = useRef<RateLimitQueue | null>(null);

  const generateDraft = async (input: {
    company: string;
    domain?: string;
    role: string;
    reqId?: string;
    insider?: string;
    insiderTitle?: string;
    jdText?: string;
  }): Promise<SentRecord> => {
    const cleanCompany = input.company.trim();
    const cleanDomain =
      (input.domain || `${cleanCompany.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`).trim();
    const cleanInsider =
      (input.insider || (track === 'Corporate / Executive' ? 'Alex Hiring Lead' : 'Prof. Area Chair')).trim();
    const cleanTitle =
      (input.insiderTitle || (track === 'Corporate / Executive' ? 'Hiring Manager / VP' : 'Faculty Chair')).trim();
    const cvFile = track === 'Corporate / Executive' ? profile.execCvName : profile.acadCvName;
    const patterns = buildCorporateEmailPatterns(cleanInsider, cleanDomain);
    const primary = patterns[0];

    let aiEmail = '';
    let aiNote = '';
    let resolvedTitle = cleanTitle;
    let usedFallback = false;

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
      const prompt = `Return JSON with keys: insiderTitle, emailBody (plain text, avoid: ${profile.forbiddenPhrases}), linkedinNote (<=50 words, <=290 chars, include Job ID "${input.reqId || 'Open Role'}" and email "${profile.email}").
Company: ${cleanCompany}, Role: ${input.role}, ReqID: ${input.reqId || 'Open Role'}, Mode: ${mode}, Track: ${track}, Insider: ${cleanInsider}, CV: ${cvFile}.
Context: ${(input.jdText || '').slice(0, 500)}`;

      const raw = await adapter.generateCompletion(
        prompt,
        apiKey,
        {
          modelId: byok.modelId || PROVIDER_CATALOG[byok.provider].defaultModelId,
          temperature: byok.temperature,
          maxTokens: byok.maxTokens,
          jsonMode: true
        },
        byok.customBaseUrl || PROVIDER_CATALOG[byok.provider].defaultBaseUrl,
        byok.corsProxyConsent ? byok.corsProxyUrl : undefined
      );
      const parsed = JSON.parse(raw) as { insiderTitle?: string; emailBody?: string; linkedinNote?: string };
      if (parsed.insiderTitle && !input.insiderTitle) resolvedTitle = parsed.insiderTitle;
      if (parsed.emailBody) aiEmail = parsed.emailBody;
      if (parsed.linkedinNote) aiNote = parsed.linkedinNote.slice(0, 300);
    } catch (err) {
      if (byok.provider !== 'demo') {
        usedFallback = true;
        onNotify(formatFriendlyAiError(err, PROVIDER_CATALOG[byok.provider].shortName), 'warn');
      }
    }

    const rec: SentRecord = {
      id: `omg-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      company: cleanCompany,
      domain: cleanDomain,
      role: input.role.trim(),
      reqId: (input.reqId || '').trim(),
      insider: cleanInsider,
      insiderTitle: resolvedTitle,
      activeEmail: primary.email,
      pattern: primary.pattern,
      attempts: 1,
      status: 'queued',
      statusNote: 'Drafted · Ready to Send',
      bouncedEmails: [],
      linkedin: '',
      mode,
      track,
      cvFile,
      emailBody: '',
      linkedinNote: '',
      source:
        byok.provider === 'demo'
          ? 'Demo Engine'
          : usedFallback
            ? `Demo Fallback (${PROVIDER_CATALOG[byok.provider].shortName} Error)`
            : `BYOK (${PROVIDER_CATALOG[byok.provider].shortName})`,
      createdAt: Date.now()
    };
    rec.emailBody = aiEmail || buildPlainTextEmail(rec, profile);
    rec.linkedinNote = aiNote || buildLinkedInNote(rec, profile);
    return rec;
  };

  const handleRunSingle = async () => {
    if (!company.trim() || !role.trim()) {
      onNotify('Please enter both Company Name and Target Role.', 'warn');
      return;
    }
    setActiveStage(1);
    setStageMsg(`Parsing ${company} · ${role}...`);
    await new Promise((r) => setTimeout(r, 150));
    setActiveStage(2);
    setStageMsg(`Resolving insider contact & track (${track})...`);
    await new Promise((r) => setTimeout(r, 150));
    setActiveStage(3);
    setStageMsg('Computing top 3 corporate email hypotheses...');
    await new Promise((r) => setTimeout(r, 150));
    setActiveStage(4);
    setStageMsg(`Routing CV & synthesizing draft via ${PROVIDER_CATALOG[byok.provider].shortName}...`);
    const rec = await generateDraft({ company, domain, role, reqId, insider, insiderTitle, jdText });
    setActiveStage(5);
    setStageMsg(`Committed ${rec.activeEmail} to Sent & Logs (Ready for 1-click Gmail).`);
    await onAddRecords([rec]);
    setLatestId(rec.id);
    onNotify(`Draft generated for ${rec.company} (${rec.activeEmail}).`, 'ok');
  };

  const handleRunUrl = async () => {
    const parsed = parseJobUrl(urlInput);
    if (!parsed) {
      onNotify('Please paste a valid https:// job posting URL.', 'warn');
      return;
    }
    setCompany(parsed.company);
    setDomain(parsed.domain);
    setReqId(parsed.reqId);
    setRole(parsed.role || 'Senior Leadership Role');
    const rec = await generateDraft({
      company: parsed.company,
      domain: parsed.domain,
      reqId: parsed.reqId,
      role: parsed.role || 'Senior Leadership Role'
    });
    await onAddRecords([rec]);
    setLatestId(rec.id);
    setActiveStage(5);
    setStageMsg(`Extracted ${parsed.company} from URL & queued draft.`);
    onNotify(`URL parsed for ${parsed.company}.`, 'ok');
  };

  const handleBulkUpload = async (file?: File) => {
    if (!file) return;
    const buf = await file.arrayBuffer();
    const contacts = parseContactsFromArrayBuffer(buf);
    if (contacts.length === 0) {
      onNotify('No valid contact rows found in uploaded file.', 'err');
      return;
    }
    const q = new RateLimitQueue({
      delayMs: byok.provider === 'demo' ? 50 : byok.delayMs,
      onProgress: (p) => setBulkProgress(p)
    });
    queueRef.current = q;

    const batchOut: SentRecord[] = [];
    await q.runBatch(contacts, async (c) => {
      const rec = await generateDraft({
        company: c.company,
        role: c.role || 'Open Role',
        insider: c.name,
        insiderTitle: c.title
      });
      batchOut.push(rec);
      return rec;
    });
    await onAddRecords(batchOut);
    setActiveStage(5);
    setStageMsg(`Bulk queue completed: ${batchOut.length} drafts created.`);
    onNotify(`Bulk processed ${batchOut.length} row(s) from ${file.name}.`, 'ok');
  };

  const fillSample = () => {
    setCompany('Linear');
    setDomain('linear.app');
    setRole('Principal Product Growth Manager');
    setReqId('PUB-LIN-2026');
    setInsider('Sam Rivera');
    setInsiderTitle('Head of Growth');
    setJdText('Lead product-led growth, ecosystem partnerships, and enterprise self-serve expansion.');
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Input Studio */}
      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-extrabold text-[#0f2a4a] dark:text-white">Universal Ingest &amp; Run Engine</h1>
            <p className="text-xs text-slate-600 dark:text-slate-400">Paste JD, drop ATS URL, or bulk upload .xlsx / .csv</p>
          </div>
          <button
            type="button"
            onClick={fillSample}
            className="rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-200"
          >
            Fill Sample Role
          </button>
        </div>

        {/* Mode & Track */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">Application Mode</span>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setMode('already_applied')}
                className={`rounded-lg py-1.5 text-xs font-bold ${mode === 'already_applied' ? 'bg-[#0f2a4a] text-white dark:bg-[#0d9488]' : 'text-slate-600 dark:text-slate-400'}`}
              >
                Mode A: Applied
              </button>
              <button
                type="button"
                onClick={() => setMode('not_applied')}
                className={`rounded-lg py-1.5 text-xs font-bold ${mode === 'not_applied' ? 'bg-[#0f2a4a] text-white dark:bg-[#0d9488]' : 'text-slate-600 dark:text-slate-400'}`}
              >
                Mode B: Pre-Apply
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="ingest-track" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Career Track &amp; Smart CV Route
            </label>
            <select
              id="ingest-track"
              value={track}
              onChange={(e) => setTrack(e.target.value as CareerTrack)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="Corporate / Executive">Corporate / Executive → Executive CV</option>
              <option value="Professor of Practice">Professor of Practice → Academic CV</option>
              <option value="PhD / Research">PhD / Research (PI Outreach) → Academic CV</option>
            </select>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 border-b border-slate-200 pb-3 dark:border-slate-800">
          {[
            { id: 'jd', label: 'Copy-Paste JD', icon: <FileText className="h-3.5 w-3.5" /> },
            { id: 'url', label: 'ATS Job URL', icon: <LinkIcon className="h-3.5 w-3.5" /> },
            { id: 'csv', label: 'Bulk CSV / XLSX', icon: <UploadCloud className="h-3.5 w-3.5" /> }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as 'jd' | 'url' | 'csv')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === t.id
                  ? 'bg-[#0f2a4a] text-white dark:bg-[#0d9488]'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {tab === 'jd' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input aria-label="Company Name" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company Name *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
              <input aria-label="Company Domain" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="Domain (auto-inferred, e.g. linear.app)" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
              <input aria-label="Target Role Title" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Target Role Title *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
              <input aria-label="Job Req ID" value={reqId} onChange={(e) => setReqId(e.target.value)} placeholder="Req / Job ID (optional)" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
              <input aria-label="Target Insider Name" value={insider} onChange={(e) => setInsider(e.target.value)} placeholder="Target Insider Name" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
              <input aria-label="Insider Title" value={insiderTitle} onChange={(e) => setInsiderTitle(e.target.value)} placeholder="Insider Title" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
            </div>
            <textarea
              aria-label="Job Description Context"
              rows={4}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste Job Description or hiring context..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="button"
              onClick={handleRunSingle}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-4 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-[#0f766e]"
            >
              <Play className="h-4 w-4" /> Run 5-Stage Engine &amp; Generate Drafts
            </button>
          </div>
        )}

        {tab === 'url' && (
          <div className="space-y-3">
            <input
              aria-label="ATS Job Posting URL"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://boards.greenhouse.io/databricks/jobs/7492011"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="button"
              onClick={handleRunUrl}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-4 py-3 text-xs font-extrabold text-white hover:bg-[#0f766e]"
            >
              <LinkIcon className="h-4 w-4" /> Extract ATS URL &amp; Generate Draft
            </button>
          </div>
        )}

        {tab === 'csv' && (
          <div className="space-y-4">
            <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-950">
              <UploadCloud className="mx-auto h-8 w-8 text-[#0d9488]" />
              <div className="mt-2 text-sm font-bold text-[#0f2a4a] dark:text-white">
                Upload 14-Column .xlsx or .csv Batch
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Uses client-side rate-limit queue ({byok.delayMs}ms delay + HTTP 429 exponential backoff)
              </p>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => handleBulkUpload(e.target.files?.[0])}
              />
            </label>

            {bulkProgress && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2 dark:border-slate-700 dark:bg-slate-950">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>
                    Queue Progress: {bulkProgress.completed}/{bulkProgress.total} (Retries: {bulkProgress.retries})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const q = queueRef.current;
                      if (!q) return;
                      if (q.isPaused()) q.resume();
                      else q.pause();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                  >
                    <Pause className="h-3 w-3" /> Pause / Resume
                  </button>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full bg-[#0d9488] transition-all"
                    style={{
                      width: `${bulkProgress.total ? Math.round((bulkProgress.completed / bulkProgress.total) * 100) : 0}%`
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Right Execution Monitor */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-[#0f2a4a] dark:text-white">Live Execution Monitor</h2>
          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-900 border border-teal-200 dark:bg-teal-950 dark:text-teal-300 dark:border-teal-800">
            {activeStage === 5 ? 'Completed' : activeStage > 0 ? `Stage ${activeStage}/5` : 'Idle'}
          </span>
        </div>

        <ol className="space-y-2.5 text-xs">
          {[
            'JD / URL Parser & Track Classifier',
            'Affinity-First Insider Discovery',
            'Corporate Email Pattern Waterfall (Max 3 Tries)',
            'Smart CV Router & BYOK AI Copy Synthesis',
            'Commit Draft to Sent Log & Enable Bounce Monitor'
          ].map((label, idx) => {
            const stepNum = idx + 1;
            const done = activeStage > stepNum || activeStage === 5;
            const active = activeStage === stepNum && activeStage < 5;
            return (
              <li
                key={label}
                className={`flex items-center gap-3 rounded-xl border p-3 ${
                  done
                    ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30'
                    : active
                      ? 'border-teal-400 bg-teal-50 dark:border-teal-700 dark:bg-teal-950/30'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950'
                }`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0f2a4a] text-[10px] font-bold text-white dark:bg-[#0d9488]">
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : stepNum}
                </span>
                <span className="font-semibold text-[#0f2a4a] dark:text-slate-100">{label}</span>
              </li>
            );
          })}
        </ol>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
          {stageMsg}
          {latestId && (
            <button
              type="button"
              onClick={() => onInspectRecord(latestId)}
              className="mt-2 block text-xs font-bold text-[#0d9488] underline underline-offset-2"
            >
              Inspect Generated Email &amp; ≤300-char LinkedIn Note →
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
