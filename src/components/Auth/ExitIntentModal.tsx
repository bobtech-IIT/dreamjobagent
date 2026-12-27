import React, { useState } from 'react';
import { X, Gift, CheckCircle2, Mail, FileDown, Copy } from 'lucide-react';
import { isValidEmail, sendPromptGuideEmail } from '../../security/otpAuth';
import { setKv } from '../../db/database';
import { LEGAL_CONFIG } from '../../constants/legal';

interface ExitIntentModalProps {
  open: boolean;
  onClose: () => void;
}

export const ExitIntentModal: React.FC<ExitIntentModalProps> = ({ open, onClose }) => {
  const [email, setEmail] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!isValidEmail(clean)) {
      setError('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await setKv('exit_lead_email', { email: clean, ts: Date.now() });
      // Silently trigger live email delivery if an email backend is configured; never show developer warnings
      sendPromptGuideEmail(clean).catch(() => {});
      setUnlocked(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-modal-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close popup"
          className="absolute right-3.5 top-3.5 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>

        {!unlocked ? (
          <>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-[#0d9488] dark:border-teal-800 dark:bg-teal-950">
              <Gift className="h-5 w-5" />
            </div>
            <h2 id="exit-modal-title" className="mt-3 text-xl font-extrabold text-[#0f2a4a] dark:text-white">
              Free Prompt Engineering Guide (PDF) + ₹200 Coupon
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Enter your email to instantly unlock our <strong>5 Battle-Tested LinkedIn Referral Prompts (PDF)</strong> plus discount coupon <strong>OMG200</strong>.
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-2.5">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  required
                />
              </div>
              {error && <p className="text-[11px] font-semibold text-rose-600">{error}</p>}
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#0d9488] py-2.5 text-xs font-extrabold text-white hover:bg-[#0f766e] disabled:opacity-60"
              >
                {busy ? 'Unlocking...' : 'Unlock Free PDF & ₹200 Coupon'}
              </button>
            </form>
            <p className="mt-2.5 text-center text-[10px] text-slate-400">
              Instant download · Zero spam · No credit card required.
            </p>
          </>
        ) : (
          <div className="space-y-3.5 py-2 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#0d9488]" />
            <h2 className="text-lg font-extrabold text-[#0f2a4a] dark:text-white">
              Unlocked for {email}!
            </h2>

            <div className="rounded-xl border-2 border-dashed border-teal-400 bg-teal-50 p-3 dark:bg-teal-950/40">
              <div className="text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                Your Topmate Discount Coupon
              </div>
              <div className="mt-1 flex items-center justify-center gap-2">
                <span className="font-mono-code text-xl font-extrabold tracking-wider text-[#0f2a4a] dark:text-white">
                  OMG200
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText('OMG200');
                    setCopied(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-white px-2 py-1 text-[10px] font-bold text-[#0f2a4a]"
                >
                  <Copy className="h-3 w-3" /> {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <a
              href="./OMG-Prompt-Engineering-Guide.pdf"
              download="OMG-Prompt-Engineering-Guide.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] py-2.5 text-xs font-extrabold text-white hover:bg-[#0f766e]"
            >
              <FileDown className="h-4 w-4" /> Download Prompt Engineering Guide (PDF)
            </a>

            <a
              href={LEGAL_CONFIG.topmateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full rounded-xl bg-[#0f2a4a] py-2 text-xs font-bold text-white hover:bg-[#1a3f6b]"
            >
              Apply OMG200 on Topmate →
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
