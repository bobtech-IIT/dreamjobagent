import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Trash2,
  Lock,
  FileText,
  Scale,
  RefreshCcw,
  KeyRound,
  ArrowLeft
} from 'lucide-react';
import type { AppView, LicenseState } from '../../types';
import { LEGAL_CONFIG } from '../../constants/legal';
import { DemoWalkthroughPlayer } from '../Auth/DemoWalkthroughPlayer';

interface LegalPageProps {
  view: 'about' | 'privacy' | 'terms' | 'refund' | 'checkout';
  license: LicenseState;
  onBack: () => void;
  onNavigate: (view: AppView) => void;
  onWipeAllData: () => Promise<void>;
  onRecordCheckoutConsent: (timestamp: string, keyInput?: string) => void;
}

export const LegalPages: React.FC<LegalPageProps> = ({
  view,
  license,
  onBack,
  onNavigate,
  onWipeAllData,
  onRecordCheckoutConsent
}) => {
  const [consentChecked, setConsentChecked] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [wiping, setWiping] = useState(false);
  const [checkoutDone, setCheckoutDone] = useState(false);

  const handleWipe = async () => {
    const confirmed = window.confirm(
      'DPDP Act 2023 Right to Erasure: This will permanently delete ALL CRM contacts, sent logs, uploaded CV PDFs, and encrypted API keys from this browser. Continue?'
    );
    if (!confirmed) return;
    setWiping(true);
    try {
      await onWipeAllData();
    } finally {
      setWiping(false);
    }
  };

  const handlePayClick = () => {
    if (!consentChecked) return;
    const ts = new Date().toISOString();
    onRecordCheckoutConsent(ts, keyInput.trim() || undefined);
    setCheckoutDone(true);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0d9488] hover:text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Workspace
      </button>

      {/* ==================== SURFACE 1: CHECKOUT & SALES GATE ==================== */}
      {view === 'checkout' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <span className="inline-block rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-teal-800 border border-teal-200 dark:bg-teal-950 dark:text-teal-300 dark:border-teal-800">
                Pre-Checkout Legal Gate
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-[#0f2a4a] dark:text-white">
                OMG Agent v1.x — One-Time Lifetime License ({LEGAL_CONFIG.priceLabel})
              </h1>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Global equivalent: {LEGAL_CONFIG.priceUsdEquiv} · HSN/SAC Code: <span className="font-mono-code font-semibold">{LEGAL_CONFIG.hsnSacCode}</span>
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-extrabold text-[#0f2a4a] dark:text-white">{LEGAL_CONFIG.priceLabel}</div>
              <div className="text-[11px] font-medium text-teal-700 dark:text-teal-300">One-Time · Software Access Only</div>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            <strong>Mandatory Disclosure:</strong> {LEGAL_CONFIG.coreStatement}
          </div>

          {/* What's Included vs Not Included */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
              <h2 className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" /> What&apos;s Included
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-emerald-950 dark:text-emerald-200">
                <li>• Lifetime access to OMG Agent v1.x workflow automation UI</li>
                <li>• Command Center, Ingest Engine, LinkedIn CRM &amp; Bounce Log</li>
                <li>• Nifty 500 + Global MNC searchable company directory</li>
                <li>• Bi-directional 14-column Excel (.xlsx) &amp; CSV sync</li>
                <li>• Open BYOK router (Gemini, Groq, OpenRouter, Ollama, Custom)</li>
                <li>• Up to 3 browser device activations per license key</li>
              </ul>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-800 dark:bg-rose-950/30">
              <h2 className="flex items-center gap-2 text-sm font-bold text-rose-900 dark:text-rose-300">
                <XCircle className="h-4 w-4" /> What&apos;s NOT Included
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-rose-950 dark:text-rose-200">
                <li>• No bundled AI credits or hosted LLM token allowances</li>
                <li>• No OpenAI, Claude, Gemini, or Groq paid subscriptions</li>
                <li>• No automated LinkedIn scraping, botting, or auto-clicking</li>
                <li>• No bulk unsolicited spam dispatch infrastructure</li>
                <li>• No cloud database hosting of your CVs or API keys</li>
              </ul>
            </div>
          </div>

          {/* Invoice Preview */}
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-700 dark:bg-slate-800/60">
            <div className="font-bold text-[#0f2a4a] dark:text-white">Invoice Line-Item Preview</div>
            <p className="mt-1 font-mono-code text-[11px] text-slate-700 dark:text-slate-300">
              {LEGAL_CONFIG.invoiceLineItem}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Seller: {LEGAL_CONFIG.legalEntity} · Address: {LEGAL_CONFIG.registeredAddress} · {LEGAL_CONFIG.gstin}
            </p>
          </div>

          {/* Unchecked Pre-Checkout Consent Checkbox */}
          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border-2 border-slate-300 bg-white p-4 transition hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-950">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#0d9488]"
            />
            <span className="text-xs leading-relaxed text-slate-800 dark:text-slate-200">
              I understand that <strong>{LEGAL_CONFIG.priceLabel} covers software access only</strong> and that all AI features run exclusively via my own third-party API key (<strong>BYOK</strong>), including free tiers from Google Gemini, Groq, or OpenRouter. <strong>No AI credits are included.</strong>
            </span>
          </label>

          {/* Optional License Key Restoration */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="license-restore-input" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Optional: Enter Issued License Key to Activate
              </label>
              <input
                id="license-restore-input"
                type="text"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="OMG-XXXX-XXXX-XXXX"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono-code text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div className="flex items-end">
              <a
                href={consentChecked ? LEGAL_CONFIG.topmateUrl : undefined}
                target={consentChecked ? '_blank' : undefined}
                rel={consentChecked ? 'noopener noreferrer' : undefined}
                aria-disabled={!consentChecked}
                onClick={(e) => {
                  if (!consentChecked) {
                    e.preventDefault();
                    return;
                  }
                  handlePayClick();
                }}
                className={`block w-full rounded-xl px-5 py-2.5 text-center text-sm font-bold shadow-sm transition ${
                  consentChecked
                    ? 'bg-[#0d9488] text-white hover:bg-[#0f766e]'
                    : 'cursor-not-allowed bg-slate-300 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                }`}
              >
                {consentChecked
                  ? `Get Lifetime Access — ${LEGAL_CONFIG.priceLabel} on Topmate →`
                  : `Check Box Above to Unlock Pay ${LEGAL_CONFIG.priceLabel}`}
              </a>
            </div>
          </div>

          {checkoutDone && (
            <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
              Consent timestamp recorded locally (<span className="font-mono-code">{license.consentTimestamp}</span>). Opening Topmate checkout:{' '}
              <a
                href={LEGAL_CONFIG.topmateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline"
              >
                {LEGAL_CONFIG.topmateUrl}
              </a>
            </div>
          )}

          {/* Looping Interactive Product Tour */}
          <div className="mt-6">
            <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Interactive 4-Scene Product Tour
            </h2>
            <DemoWalkthroughPlayer />
          </div>

          <p className="mt-4 text-[11px] text-slate-500 dark:text-slate-400">
            Supported checkout platforms via unified webhook adapter: Razorpay (UPI/RuPay/Cards), Cosmofeed, Topmate, Gumroad, and Lemon Squeezy.
          </p>
        </section>
      )}

      {/* ==================== SURFACE 4: ABOUT ==================== */}
      {view === 'about' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-7 w-7 text-[#0d9488]" />
            <div>
              <h1 className="text-2xl font-extrabold text-[#0f2a4a] dark:text-white">
                About OMG Agent (Dream Job Agent)
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400">Local-First Architecture · Zero Server Key Storage</p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {LEGAL_CONFIG.coreStatement}
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <Lock className="h-5 w-5 text-[#0f2a4a] dark:text-teal-400" />
              <h2 className="mt-2 text-sm font-bold text-[#0f2a4a] dark:text-white">100% Local-First Execution</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Your CRM contacts, job tracker, and CV PDFs remain exclusively inside your browser&apos;s IndexedDB and user-owned Excel / Google Sheets files.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <KeyRound className="h-5 w-5 text-[#0f2a4a] dark:text-teal-400" />
              <h2 className="mt-2 text-sm font-bold text-[#0f2a4a] dark:text-white">Zero Server Key Storage</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                API keys are encrypted at rest using Web Crypto API (AES-GCM 256-bit). Outbound AI requests go directly from your browser to your selected provider.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <ShieldCheck className="h-5 w-5 text-[#0f2a4a] dark:text-teal-400" />
              <h2 className="mt-2 text-sm font-bold text-[#0f2a4a] dark:text-white">Human-in-the-Loop Safety</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Never automates LinkedIn clicks or scrapes DOM data. Opens official search URLs and pre-fills Gmail Compose or your own self-hosted Apps Script bridge.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ==================== SURFACE 5: PRIVACY POLICY (DPDP 2023) ==================== */}
      {view === 'privacy' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <div className="flex items-center gap-3">
            <FileText className="h-7 w-7 text-[#0d9488]" />
            <div>
              <h1 className="text-2xl font-extrabold text-[#0f2a4a] dark:text-white">
                Privacy Policy (DPDP Act 2023 Compliant)
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Effective Year: {LEGAL_CONFIG.year} · Data Fiduciary: {LEGAL_CONFIG.legalEntity}
              </p>
            </div>
          </div>

          <div className="space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            <div>
              <h2 className="font-bold text-[#0f2a4a] dark:text-white">1. Exact Data Flow</h2>
              <p className="mt-1 text-xs">
                CRM rows, candidate profiles, uploaded CV PDFs, and encrypted API keys are stored strictly on your device inside browser IndexedDB / LocalStorage. Direct HTTPS calls are sent only to the AI provider endpoint you explicitly configure (e.g., Google AI Studio, Groq, OpenRouter, OpenAI, Ollama, or your custom Base URL).
              </p>
            </div>
            <div>
              <h2 className="font-bold text-[#0f2a4a] dark:text-white">2. Zero Tracking &amp; Zero Key Exfiltration</h2>
              <p className="mt-1 text-xs">
                OMG Agent contains zero third-party analytics trackers that inspect form inputs, zero server-side AI proxies by default, and never logs or transmits your API keys to the vendor.
              </p>
            </div>
            <div>
              <h2 className="font-bold text-[#0f2a4a] dark:text-white">3. Grievance Officer (DPDP Act 2023)</h2>
              <p className="mt-1 text-xs">
                Grievance Officer: <strong>{LEGAL_CONFIG.grievanceOfficer}</strong> · Email:{' '}
                <a href={`mailto:${LEGAL_CONFIG.supportEmail}`} className="text-[#0d9488] underline">
                  {LEGAL_CONFIG.supportEmail}
                </a>{' '}
                · Address: {LEGAL_CONFIG.registeredAddress}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900 dark:bg-rose-950/30">
            <h2 className="flex items-center gap-2 text-sm font-bold text-rose-900 dark:text-rose-300">
              <Trash2 className="h-4 w-4" /> Right to Erasure (1-Click Local Data Wipe)
            </h2>
            <p className="mt-1 text-xs text-rose-900/90 dark:text-rose-200">
              Instantly erase every CRM row, sent log, CV PDF, and encrypted API key stored in this browser.
            </p>
            <button
              type="button"
              onClick={handleWipe}
              disabled={wiping}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {wiping ? 'Wiping Local Storage...' : 'Wipe All Local Data & Keys'}
            </button>
          </div>
        </section>
      )}

      {/* ==================== SURFACE 6: TERMS & REFUND POLICY ==================== */}
      {(view === 'terms' || view === 'refund') && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <div className="flex items-center gap-3">
            {view === 'terms' ? (
              <Scale className="h-7 w-7 text-[#0d9488]" />
            ) : (
              <RefreshCcw className="h-7 w-7 text-[#0d9488]" />
            )}
            <div>
              <h1 className="text-2xl font-extrabold text-[#0f2a4a] dark:text-white">
                {view === 'terms' ? 'Terms of Service' : 'Refund & Chargeback Policy'}
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Consumer Protection (E-Commerce) Rules Compliant · {LEGAL_CONFIG.productName} v1.x
              </p>
            </div>
          </div>

          <div className="space-y-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <strong className="text-[#0f2a4a] dark:text-white">Definition of &ldquo;Lifetime Access&rdquo;:</strong>{' '}
              &ldquo;Lifetime&rdquo; means lifetime access to <strong>OMG Agent v1.x</strong> software updates, with a minimum 3-year cloud static hosting commitment plus a downloadable offline bundle fallback so you can run the app indefinitely on your own device.
            </div>

            <div>
              <h2 className="text-sm font-bold text-[#0f2a4a] dark:text-white">BYOK Scope &amp; Platform Guardrails</h2>
              <p className="mt-1">{LEGAL_CONFIG.coreStatement}</p>
              <p className="mt-2">
                Users agree not to use OMG Agent for unauthorized scraping, automated botting, or bulk unsolicited spam. All outreach remains strictly human-in-the-loop.
              </p>
            </div>

            <div>
              <h2 className="text-sm font-bold text-[#0f2a4a] dark:text-white">7-Day Technical Defect Refund Policy</h2>
              <p className="mt-1">
                We offer a transparent <strong>7-day refund</strong> strictly for verified technical defects unresolved by our support team within 72 hours (or prior to license activation). Because third-party AI API quotas are outside our control, free-tier rate limits or missing API keys do not constitute a software defect. Contact{' '}
                <a href={`mailto:${LEGAL_CONFIG.supportEmail}`} className="text-[#0d9488] underline">
                  {LEGAL_CONFIG.supportEmail}
                </a>{' '}
                with your invoice reference.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => onNavigate(view === 'terms' ? 'refund' : 'terms')}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-[#0f2a4a] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                View {view === 'terms' ? 'Refund Policy' : 'Terms of Service'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('checkout')}
                className="rounded-lg bg-[#0f2a4a] px-3 py-1.5 font-semibold text-white hover:bg-[#1a3f6b] dark:bg-[#0d9488]"
              >
                View Pre-Checkout Disclosures
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
