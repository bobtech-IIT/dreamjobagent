import React, { useState } from 'react';
import { X, Gift, CheckCircle2, Mail } from 'lucide-react';
import { isValidEmail } from '../../security/otpAuth';
import { setKv } from '../../db/database';

interface ExitIntentModalProps {
  open: boolean;
  onClose: () => void;
}

export const ExitIntentModal: React.FC<ExitIntentModalProps> = ({ open, onClose }) => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    await setKv('exit_lead_email', { email: email.trim().toLowerCase(), ts: Date.now() });
    setSubmitted(true);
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

        {!submitted ? (
          <>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#0d9488] border border-teal-200 dark:bg-teal-950 dark:border-teal-800">
              <Gift className="h-5 w-5" />
            </div>
            <h2 id="exit-modal-title" className="mt-3 text-xl font-extrabold text-[#0f2a4a] dark:text-white">
              Wait — Grab a Free Referral Guide + ₹200 Coupon
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Not ready to sign in yet? Leave your email to get our <strong>LinkedIn Referral Prompt Engineering Guide</strong> plus coupon code <strong>OMG200</strong>.
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-2.5">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  required
                />
              </div>
              {error && <p className="text-[11px] font-semibold text-rose-600">{error}</p>}
              <button
                type="submit"
                className="w-full rounded-xl bg-[#0d9488] py-2.5 text-xs font-extrabold text-white hover:bg-[#0f766e]"
              >
                Send My Free Guide &amp; Coupon
              </button>
            </form>
            <p className="mt-2.5 text-center text-[10px] text-slate-400">
              No spam. Zero credit card required.
            </p>
          </>
        ) : (
          <div className="space-y-3 text-center py-2">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#0d9488]" />
            <h2 className="text-lg font-extrabold text-[#0f2a4a] dark:text-white">Unlocked for {email}</h2>
            <div className="rounded-xl border border-dashed border-teal-400 bg-teal-50 p-3 dark:bg-teal-950/40">
              <div className="text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                Your Coupon Code
              </div>
              <div className="mt-1 font-mono-code text-xl font-extrabold text-[#0f2a4a] dark:text-white">
                OMG200
              </div>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              <strong>Starter Prompt:</strong> &ldquo;Write a 40-word zero-ask LinkedIn note to a Senior Director at [Company] before applying for [Role]. Reference one shared focus area.&rdquo;
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-[#0f2a4a] py-2 text-xs font-bold text-white"
            >
              Back to Home
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
