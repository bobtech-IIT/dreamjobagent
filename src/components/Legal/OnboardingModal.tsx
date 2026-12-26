import React, { useEffect, useRef } from 'react';
import { ShieldCheck, KeyRound, Sparkles, ExternalLink, X } from 'lucide-react';
import { LEGAL_CONFIG } from '../../constants/legal';

interface OnboardingModalProps {
  open: boolean;
  onAcknowledge: (mode: 'demo' | 'setup') => void;
}

/**
 * Mandatory Trust Surface #2: First-Run Onboarding Modal.
 * Shown once per license activation; requires explicit "I Understand (BYOK)" click to dismiss.
 */
export const OnboardingModal: React.FC<OnboardingModalProps> = ({ open, onAcknowledge }) => {
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      btnRef.current?.focus();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0f2a4a] text-white dark:bg-[#0d9488]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="onboarding-title" className="text-lg font-extrabold text-[#0f2a4a] dark:text-white">
                Welcome to OMG Agent (BYOK)
              </h2>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                100% Local-First · Software Access Only
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onAcknowledge('demo')}
            aria-label="Acknowledge BYOK terms and continue in Demo Mode"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs leading-relaxed text-teal-950 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200">
          {LEGAL_CONFIG.coreStatement}
        </p>

        <ul className="mt-4 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f2a4a] text-[10px] font-bold text-white dark:bg-[#0d9488]">
              1
            </span>
            <span>
              <strong>Zero Bundled AI Credits:</strong> You pay once for the software license. AI drafts run directly from your browser using your own API key (zero markup).
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f2a4a] text-[10px] font-bold text-white dark:bg-[#0d9488]">
              2
            </span>
            <span>
              <strong>Start Free in &lt;90 Seconds:</strong> Plug in generous zero-cost keys from Google AI Studio (Gemini 4 Hydrogen / 3.8 Flash / Gemma 4), Groq, OpenRouter <code className="font-mono-code">:free</code>, or local Ollama.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0f2a4a] text-[10px] font-bold text-white dark:bg-[#0d9488]">
              3
            </span>
            <span>
              <strong>Keys Never Leave Your Device:</strong> API keys are AES-GCM encrypted in your browser IndexedDB. No backend server ever sees your keys, CVs, or CRM contacts.
            </span>
          </li>
        </ul>

        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#0d9488] hover:text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Free Gemini Key <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://console.groq.com/keys"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#0d9488] hover:text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Free Groq Key <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://openrouter.ai/keys"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#0d9488] hover:text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            OpenRouter :free <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => onAcknowledge('setup')}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#0f2a4a] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
          >
            <KeyRound className="h-3.5 w-3.5" />
            I Understand (BYOK) — Setup Key
          </button>
          <button
            ref={btnRef}
            type="button"
            onClick={() => onAcknowledge('demo')}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#0f766e]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            I Understand (BYOK) — Start Demo Mode
          </button>
        </div>
      </div>
    </div>
  );
};
