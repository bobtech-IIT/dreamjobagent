import React, { useEffect } from 'react';
import { X, ExternalLink, Zap, Clock, ShieldCheck } from 'lucide-react';
import type { BYOKProviderId } from '../../types';

interface QuickStartDrawerProps {
  open: boolean;
  onClose: () => void;
  onSelectProvider: (provider: BYOKProviderId) => void;
}

const GUIDES: Array<{
  provider: BYOKProviderId;
  title: string;
  badge: string;
  time: string;
  url: string;
  steps: string[];
}> = [
  {
    provider: 'gemini',
    title: 'Google AI Studio (Gemini)',
    badge: 'Recommended Default',
    time: '~45 sec',
    url: 'https://aistudio.google.com/apikey',
    steps: [
      'Sign in to Google AI Studio and click "Create API key".',
      'Copy the AIzaSy... key (no credit card needed for Gemini 4 Hydrogen, 3.8 Flash, 3.5 Flash-Lite & Gemma 4).',
      'Paste it into BYOK & Rules → click "Fetch Live Models" → "Test Connection".'
    ]
  },
  {
    provider: 'groq',
    title: 'Groq Cloud (Ultra-Fast)',
    badge: 'Free Dev Tier',
    time: '~40 sec',
    url: 'https://console.groq.com/keys',
    steps: [
      'Open Groq Console → API Keys → "Create API Key".',
      'Copy the gsk_... key (generous free tier, <1s drafts).',
      'Select Groq in BYOK & Rules → paste key → pick Llama 3.3 70B.'
    ]
  },
  {
    provider: 'openrouter',
    title: 'OpenRouter (:free Models)',
    badge: '200+ Models',
    time: '~60 sec',
    url: 'https://openrouter.ai/keys',
    steps: [
      'Create a free OpenRouter account and generate a key.',
      'Paste sk-or-v1-... into BYOK & Rules.',
      'Toggle "Free Models Only" to browse zero-cost :free models from multiple labs.'
    ]
  }
];

export const QuickStartDrawer: React.FC<QuickStartDrawerProps> = ({
  open,
  onClose,
  onSelectProvider
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quickstart-title"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-[#0d9488]" />
              <h2 id="quickstart-title" className="text-base font-extrabold text-[#0f2a4a] dark:text-white">
                Free API Quick-Start (&lt;90s)
              </h2>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
              Start generating AI drafts at ₹0 API cost with zero vendor lock-in.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Free API Quick-Start Drawer"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="custom-scroll flex-1 space-y-4 overflow-y-auto p-5">
          {GUIDES.map((g) => (
            <div
              key={g.provider}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#0f2a4a] dark:text-white">{g.title}</h3>
                  <div className="mt-1 flex items-center gap-2 text-[10px] font-semibold">
                    <span className="rounded-full bg-teal-100 px-2 py-0.5 text-teal-900 dark:bg-teal-950 dark:text-teal-300">
                      {g.badge}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <Clock className="h-3 w-3" /> {g.time}
                    </span>
                  </div>
                </div>
                <a
                  href={g.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0f2a4a] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1a3f6b] dark:bg-[#0d9488]"
                >
                  Get Key <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <ol className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {g.steps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-[#0f2a4a] dark:bg-slate-800 dark:text-teal-300">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>

              <button
                type="button"
                onClick={() => {
                  onSelectProvider(g.provider);
                  onClose();
                }}
                className="mt-3 w-full rounded-lg border border-slate-300 bg-white py-1.5 text-xs font-semibold text-[#0f2a4a] hover:border-[#0d9488] hover:text-[#0d9488] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                Switch to {g.title.split(' ')[0]} in Settings
              </button>
            </div>
          ))}

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              100% Offline? Use Ollama or Demo Mode
            </div>
            <p className="mt-1 text-[11px]">
              Point Base URL to <code className="font-mono-code">http://localhost:11434/v1</code> for local Ollama/LM Studio with zero external API calls.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
