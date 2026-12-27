import React, { useState } from 'react';
import { Lock, CheckCircle2, ArrowRight, KeyRound, X, Sparkles, PhoneCall } from 'lucide-react';
import { LEGAL_CONFIG } from '../../constants/legal';

interface PaywallModalProps {
  open: boolean;
  email: string;
  used: number;
  max: number;
  onClose: () => void;
  onActivateKey: (key: string) => Promise<{ ok: boolean; error?: string }>;
}

export const PaywallModal: React.FC<PaywallModalProps> = ({
  open,
  email,
  used,
  max,
  onClose,
  onActivateKey
}) => {
  const [keyInput, setKeyInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await onActivateKey(keyInput);
      if (!res.ok) setError(res.error || 'Invalid license key.');
      else onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close upgrade dialog"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
          <Lock className="h-3 w-3" /> Free Quota ({used}/{max} Used)
        </div>

        <h2 id="paywall-title" className="mt-3 text-xl font-extrabold text-[#0f2a4a] dark:text-white">
          Unlock Unlimited Top-3 Referral Searches
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          Account <strong>{email}</strong> can upgrade once for <strong>₹999 lifetime access</strong> — zero monthly subscriptions, plus free Phase 2 updates.
        </p>

        <ul className="mt-4 space-y-2 text-xs text-slate-700 dark:text-slate-300">
          <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#0d9488]" /> Unlimited Top-3 best-fit referral searches</li>
          <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#0d9488]" /> Live DNS MX verification &amp; 3-Try Bounce Loop</li>
          <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#0d9488]" /> 14-Column Excel CRM sync + Setup Guide PDF</li>
          <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#0d9488]" /> Use any API Key (Gemini, Groq, OpenRouter, Ollama)</li>
        </ul>

        <a
          href={LEGAL_CONFIG.topmateUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#0f766e] transition"
        >
          Upgrade to Lifetime — ₹999 on Topmate <ArrowRight className="h-4 w-4" />
        </a>

        {/* High-Margin Upsell Card */}
        <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 dark:border-teal-800 dark:bg-teal-950/30">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                <Sparkles className="h-3 w-3" /> Popular Add-On Upsell
              </div>
              <div className="mt-0.5 text-xs font-extrabold text-[#0f2a4a] dark:text-white">
                1:1 Executive Referral &amp; Resume Strategy Call
              </div>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                Direct 1:1 review with a 20-year senior leader &amp; IIT alumnus to audit your target roles and outreach.
              </p>
            </div>
            <a
              href={LEGAL_CONFIG.topmateProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0f2a4a] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#1a3f6b]"
            >
              <PhoneCall className="h-3 w-3" /> Book 1:1
            </a>
          </div>
        </div>

        <form onSubmit={handleActivate} className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
          <label htmlFor="paywall-key" className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
            <KeyRound className="h-3.5 w-3.5 text-[#0d9488]" /> Already purchased? Activate your signed license key
          </label>
          <div className="flex gap-2">
            <input
              id="paywall-key"
              type="text"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="OMG-XXXX-XXXX-XXXX"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono-code text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="submit"
              disabled={loading || !keyInput.trim()}
              className="rounded-xl bg-[#0f2a4a] px-4 py-2 text-xs font-bold text-white hover:bg-[#1a3f6b] disabled:opacity-50"
            >
              {loading ? '...' : 'Unlock'}
            </button>
          </div>
          {error && <p className="mt-1.5 text-[11px] font-semibold text-rose-600">{error}</p>}
        </form>
      </div>
    </div>
  );
};
