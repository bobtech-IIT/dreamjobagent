import React, { useState } from 'react';
import { X, Gift, CheckCircle2, Mail, FileDown, AlertTriangle } from 'lucide-react';
import { sendPromptGuideEmail } from '../../security/otpAuth';

interface ExitIntentModalProps {
  open: boolean;
  onClose: () => void;
}

export const ExitIntentModal: React.FC<ExitIntentModalProps> = ({ open, onClose }) => {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string; needsBackend?: boolean } | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setResult(null);
    try {
      const res = await sendPromptGuideEmail(email);
      setResult(res);
    } finally {
      setSending(false);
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

        {!result?.ok ? (
          <>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-[#0d9488] dark:border-teal-800 dark:bg-teal-950">
              <Gift className="h-5 w-5" />
            </div>
            <h2 id="exit-modal-title" className="mt-3 text-xl font-extrabold text-[#0f2a4a] dark:text-white">
              Free Prompt Engineering Guide (PDF) + ₹200 Coupon
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Enter your email to receive the actual <strong>OMG-Prompt-Engineering-Guide.pdf</strong> + coupon <strong>OMG200</strong> in your inbox.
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

              {result && !result.ok && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-[11px] text-amber-950 space-y-2 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  <div className="flex items-start gap-1.5 font-semibold">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>{result.message}</span>
                  </div>
                  <a
                    href="./OMG-Prompt-Engineering-Guide.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0f2a4a] px-3 py-1.5 text-[11px] font-bold text-white"
                  >
                    <FileDown className="h-3.5 w-3.5" /> Download PDF Directly
                  </a>
                </div>
              )}

              <button
                type="submit"
                disabled={sending}
                className="w-full rounded-xl bg-[#0d9488] py-2.5 text-xs font-extrabold text-white hover:bg-[#0f766e] disabled:opacity-60"
              >
                {sending ? 'Sending Real Email...' : 'Email Me the PDF & Coupon'}
              </button>
            </form>
          </>
        ) : (
          <div className="space-y-3 py-2 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#0d9488]" />
            <h2 className="text-lg font-extrabold text-[#0f2a4a] dark:text-white">Sent to {email}!</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">{result.message}</p>
            <a
              href="./OMG-Prompt-Engineering-Guide.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] px-4 py-2 text-xs font-bold text-white"
            >
              <FileDown className="h-3.5 w-3.5" /> Also Open PDF Now
            </a>
            <button
              type="button"
              onClick={onClose}
              className="block w-full rounded-xl bg-[#0f2a4a] py-2 text-xs font-bold text-white"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
