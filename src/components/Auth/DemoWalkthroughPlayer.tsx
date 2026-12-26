import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  CheckCircle2,
  RotateCw,
  Copy,
  KeyRound,
  Sparkles,
  FileSpreadsheet,
  ArrowRight
} from 'lucide-react';

interface DemoScene {
  id: number;
  title: string;
  subtitle: string;
  durationMs: number;
}

const SCENES: DemoScene[] = [
  { id: 0, title: '1. Ingest Job & Auto-Draft', subtitle: 'Paste JD, ATS URL, or CSV → 5-Stage AI Engine', durationMs: 3600 },
  { id: 1, title: '2. 3-Try Bounce Waterfall', subtitle: 'Auto-rotates patterns, drops cleanly to LinkedIn-Only', durationMs: 3600 },
  { id: 2, title: '3. LinkedIn CRM & Msg A/B', subtitle: 'Nifty 500 + Global MNCs + 14-Col Excel Sync', durationMs: 3600 },
  { id: 3, title: '4. Free BYOK AI Hub', subtitle: 'Gemini 4 Hydrogen, Groq, OpenRouter :free & Ollama', durationMs: 3600 }
];

/**
 * Lightweight, crisp auto-playing screen-recording walkthrough player (no heavy video codec download).
 * Loops continuously across OMG Agent's 4 signature workflows so buyers see the product before signing in.
 */
export const DemoWalkthroughPlayer: React.FC = () => {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const interval = setInterval(() => {
      setTick((t) => {
        if (t >= 35) {
          setSceneIdx((prev) => (prev + 1) % SCENES.length);
          return 0;
        }
        return t + 1;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [playing]);

  const progressPct = Math.min(100, Math.round((tick / 35) * 100));
  const scene = SCENES[sceneIdx];

  const jumpTo = (idx: number) => {
    setSceneIdx(idx);
    setTick(0);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0b1120] text-slate-100 shadow-2xl">
      {/* Screen Recording Window Chrome */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/95 px-3.5 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500/90" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/90" />
          <span className="ml-2 rounded-md bg-slate-800 px-2 py-0.5 font-mono-code text-[10px] text-slate-300">
            dreamjobagent · product walkthrough
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-300 border border-rose-500/30">
            <span className={`h-1.5 w-1.5 rounded-full bg-rose-400 ${playing ? 'animate-pulse' : ''}`} />
            {playing ? 'DEMO PLAYING' : 'PAUSED'}
          </span>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause demo walkthrough' : 'Play demo walkthrough'}
            className="rounded-md border border-slate-700 bg-slate-800 p-1 text-slate-200 hover:border-teal-400 hover:text-white"
          >
            {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {/* Animated Stage Viewport */}
      <div className="relative min-h-[250px] p-4 sm:p-5">
        {/* Scene Header */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-extrabold text-teal-300">{scene.title}</div>
            <div className="text-[11px] text-slate-400">{scene.subtitle}</div>
          </div>
          <span className="rounded-full bg-slate-800/90 px-2.5 py-0.5 font-mono-code text-[10px] text-slate-300">
            0{sceneIdx + 1} / 04
          </span>
        </div>

        {/* SCENE 0: Ingest & Auto-Draft */}
        {sceneIdx === 0 && (
          <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-2 font-mono-code text-[11px]">
              <span className="text-slate-300">boards.greenhouse.io/databricks/jobs/7492011</span>
              <span className="inline-flex items-center gap-1 rounded bg-teal-500/20 px-1.5 py-0.5 text-[10px] font-bold text-teal-300">
                <Sparkles className="h-3 w-3" /> Parsed
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {[
                { label: 'JD / URL Parser', doneAt: 6 },
                { label: 'Insider Matched (RVP APJ)', doneAt: 13 },
                { label: 'Pattern Waterfall (first.last)', doneAt: 20 },
                { label: 'Smart CV + ≤300c LI Note', doneAt: 26 }
              ].map((s) => {
                const done = tick >= s.doneAt;
                return (
                  <div
                    key={s.label}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[11px] font-semibold transition-all ${
                      done
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                        : 'border-slate-800 bg-slate-950/60 text-slate-500'
                    }`}
                  >
                    <CheckCircle2 className={`h-3.5 w-3.5 ${done ? 'text-emerald-400' : 'text-slate-600'}`} />
                    <span>{s.label}</span>
                  </div>
                );
              })}
            </div>
            <div className="rounded-lg border border-teal-500/30 bg-teal-950/30 px-3 py-2 text-[11px] text-teal-200">
              {tick >= 24
                ? '✓ Draft ready: "Hi Rohan, interested in Director AI Partner Mktg (GH-749201)..." (189/300 chars)'
                : 'Synthesizing personalized plain-text email + ≤50-word referral note...'}
            </div>
          </div>
        )}

        {/* SCENE 1: 3-Try Bounce Waterfall */}
        {sceneIdx === 1 && (
          <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-[11px]">
            {[
              { tryNo: 'Try 1/3', email: 'maya.lin@gitlab.com', pat: 'first.last', status: 'Bounced', color: 'rose', showAt: 0 },
              { tryNo: 'Try 2/3', email: 'mlin@gitlab.com', pat: 'finitial+last', status: 'Bounced', color: 'amber', showAt: 10 },
              { tryNo: 'Try 3/3', email: 'maya_lin@gitlab.com', pat: 'first_last', status: 'Delivered ✓', color: 'emerald', showAt: 20 }
            ].map((row) => {
              const visible = tick >= row.showAt;
              return (
                <div
                  key={row.tryNo}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-all ${
                    !visible
                      ? 'border-slate-800/50 bg-slate-950/30 opacity-30'
                      : row.color === 'emerald'
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                        : row.color === 'amber'
                          ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                          : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="rounded bg-slate-950 px-1.5 py-0.5 font-mono-code text-[10px] font-bold">
                      {row.tryNo}
                    </span>
                    <span className="truncate font-mono-code">{row.email}</span>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 font-bold">
                    {row.color !== 'emerald' && <RotateCw className="h-3 w-3" />}
                    {row.status}
                  </span>
                </div>
              );
            })}
            <div className="pt-1 text-center text-[10px] text-slate-400">
              If Try 3/3 bounces → automatically drops email &amp; activates LinkedIn-Only fallback.
            </div>
          </div>
        )}

        {/* SCENE 2: LinkedIn CRM & 14-Col Excel */}
        {sceneIdx === 2 && (
          <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-sky-500/15 px-2 py-1 font-bold text-sky-300 border border-sky-500/30">
                Nifty 500 + Global MNCs
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-1 font-bold text-emerald-300 border border-emerald-500/30">
                <FileSpreadsheet className="h-3 w-3" /> 14-Col .xlsx Sync
              </span>
            </div>
            <div className="rounded-lg border border-slate-700 bg-slate-950 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-white">Priya Nair</span>{' '}
                  <span className="text-slate-400">· Stripe · APAC</span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition-all ${
                    tick >= 14
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-300 border border-slate-700'
                  }`}
                >
                  Asked: {tick >= 14 ? 'Yes ✓' : 'No'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 rounded bg-[#0f2a4a] px-2 py-1 text-[10px] font-bold text-white">
                  <Copy className="h-2.5 w-2.5" /> Copy Msg A (Zero-Ask)
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-teal-600 px-2 py-1 text-[10px] font-bold text-white">
                  <Copy className="h-2.5 w-2.5" /> Copy Msg B (Job ID)
                </span>
              </div>
            </div>
            <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400">
              <span>Export Excel</span>
              <ArrowRight className="h-3 w-3 text-teal-400" />
              <span>Edit Offline / Google Sheets</span>
              <ArrowRight className="h-3 w-3 text-teal-400" />
              <span>Re-Import Zero Loss</span>
            </div>
          </div>
        )}

        {/* SCENE 3: Free BYOK AI Router */}
        {sceneIdx === 3 && (
          <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-[11px]">
            <div className="grid grid-cols-2 gap-2">
              {[
                { name: 'Gemini 4 Hydrogen', tag: 'Free Tier', active: tick < 12 },
                { name: 'Groq Llama 3.3 70B', tag: '<1s Free', active: tick >= 12 && tick < 24 },
                { name: 'OpenRouter :free', tag: '200+ Models', active: tick >= 24 },
                { name: 'Ollama Local LLM', tag: 'Offline ₹0', active: false }
              ].map((p) => (
                <div
                  key={p.name}
                  className={`rounded-lg border p-2.5 transition-all ${
                    p.active
                      ? 'border-teal-400 bg-teal-500/15 text-white shadow-xs'
                      : 'border-slate-800 bg-slate-950/70 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-1 font-bold">
                    <KeyRound className={`h-3 w-3 ${p.active ? 'text-teal-300' : 'text-slate-500'}`} />
                    <span className="truncate">{p.name}</span>
                  </div>
                  <div className="mt-0.5 text-[10px] text-teal-300/90">{p.tag}</div>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-[10px] text-slate-300">
              🔒 AES-GCM encrypted inside browser IndexedDB · Zero server key storage · HTTP 429 auto-backoff
            </div>
          </div>
        )}

        {/* Timeline progress bar */}
        <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-100"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Scene Switcher Pills */}
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {SCENES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => jumpTo(s.id)}
              className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                s.id === sceneIdx
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {s.title.split('.')[0]}. {s.title.split(' ')[1]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
