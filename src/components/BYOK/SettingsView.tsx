import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  KeyRound,
  RefreshCw,
  Plug,
  Eye,
  EyeOff,
  ExternalLink,
  Zap,
  Copy,
  Send,
  FileUp,
  Trash2,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import type {
  BYOKConfig,
  BYOKProviderId,
  CandidateProfile,
  GmailBridgeConfig,
  ModelDescriptor,
  VaultBlob
} from '../../types';
import { PROVIDER_CATALOG } from '../../ai/catalog';
import { getAdapter, formatFriendlyAiError } from '../../ai/adapters';
import { encryptApiKey, decryptApiKey } from '../../security/keyVault';
import { db } from '../../db/database';

const APPS_SCRIPT_CODE = `// Self-Hosted Gmail Dispatch Bridge (40-line Google Apps Script)
// Deploy: https://script.google.com -> Deploy -> New deployment -> Web app
// Execute as: Me | Who has access: Anyone
const SECRET = "change-me-optional";

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (SECRET && SECRET !== "change-me-optional" && data.token !== SECRET) {
      return jsonOut({ ok: false, error: "Invalid token" });
    }
    const opts = {};
    if (data.attachmentBase64 && data.attachmentName) {
      const bytes = Utilities.base64Decode(data.attachmentBase64);
      opts.attachments = [Utilities.newBlob(bytes, "application/pdf", data.attachmentName)];
    }
    GmailApp.sendEmail(data.to, data.subject, data.body, opts);
    return jsonOut({ ok: true, to: data.to });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}`;

interface SettingsViewProps {
  byok: BYOKConfig;
  profile: CandidateProfile;
  bridge: GmailBridgeConfig;
  onSaveByok: (next: BYOKConfig, plainKey?: string) => Promise<void>;
  onSaveProfile: (next: CandidateProfile) => Promise<void>;
  onSaveBridge: (next: GmailBridgeConfig) => Promise<void>;
  onOpenQuickStart: () => void;
  onWipeAllData: () => Promise<void>;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  byok,
  profile,
  bridge,
  onSaveByok,
  onSaveProfile,
  onSaveBridge,
  onOpenQuickStart,
  onWipeAllData,
  onNotify
}) => {
  const [provider, setProvider] = useState<BYOKProviderId>(byok.provider);
  const [modelId, setModelId] = useState(byok.modelId);
  const [customBaseUrl, setCustomBaseUrl] = useState(byok.customBaseUrl);
  const [temperature, setTemperature] = useState(byok.temperature);
  const [maxTokens, setMaxTokens] = useState(byok.maxTokens);
  const [delayMs, setDelayMs] = useState(byok.delayMs);
  const [corsProxyUrl, setCorsProxyUrl] = useState(byok.corsProxyUrl);
  const [corsProxyConsent, setCorsProxyConsent] = useState(byok.corsProxyConsent);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [freeOnly, setFreeOnly] = useState(byok.provider === 'openrouter');
  const [models, setModels] = useState<ModelDescriptor[]>(
    PROVIDER_CATALOG[byok.provider].recommendedModels
  );
  const [loadingModels, setLoadingModels] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  const [profForm, setProfForm] = useState<CandidateProfile>(profile);
  const [bridgeForm, setBridgeForm] = useState<GmailBridgeConfig>(bridge);
  const [cvStatus, setCvStatus] = useState<{ exec?: VaultBlob; acad?: VaultBlob }>({});

  useEffect(() => {
    setProvider(byok.provider);
    setModelId(byok.modelId);
    setCustomBaseUrl(byok.customBaseUrl);
    setTemperature(byok.temperature);
    setMaxTokens(byok.maxTokens);
    setDelayMs(byok.delayMs);
    setCorsProxyUrl(byok.corsProxyUrl);
    setCorsProxyConsent(byok.corsProxyConsent);
    setModels(PROVIDER_CATALOG[byok.provider].recommendedModels);
  }, [byok]);

  useEffect(() => {
    setProfForm(profile);
  }, [profile]);

  useEffect(() => {
    setBridgeForm(bridge);
  }, [bridge]);

  useEffect(() => {
    (async () => {
      const exec = await db.cvVault.get('exec-cv');
      const acad = await db.cvVault.get('acad-cv');
      setCvStatus({ exec, acad });
    })();
  }, []);

  const meta = PROVIDER_CATALOG[provider];

  const resolveCurrentKey = async (): Promise<string> => {
    if (apiKeyInput.trim()) return apiKeyInput.trim();
    if (
      provider === byok.provider &&
      byok.encryptedKeyCipher &&
      byok.encryptedKeyIv &&
      byok.encryptedKeySalt
    ) {
      return decryptApiKey(
        {
          cipher: byok.encryptedKeyCipher,
          iv: byok.encryptedKeyIv,
          salt: byok.encryptedKeySalt,
          usesPassphrase: Boolean(byok.usesPassphrase)
        },
        passphrase
      );
    }
    return '';
  };

  const handleProviderChange = (next: BYOKProviderId) => {
    const nextMeta = PROVIDER_CATALOG[next];
    setProvider(next);
    setModelId(nextMeta.defaultModelId);
    setCustomBaseUrl(nextMeta.defaultBaseUrl);
    setModels(nextMeta.recommendedModels);
    setFreeOnly(next === 'openrouter');
    setTestResult(null);
  };

  const handleFetchModels = async () => {
    setLoadingModels(true);
    setTestResult(null);
    try {
      const key = await resolveCurrentKey();
      const adapter = getAdapter(provider);
      const list = await adapter.listModels(
        key,
        customBaseUrl || meta.defaultBaseUrl,
        corsProxyConsent ? corsProxyUrl : undefined
      );
      setModels(list);
      if (list.length > 0 && !list.some((m) => m.id === modelId)) {
        setModelId(list[0].id);
      }
      onNotify(`Discovered ${list.length} live model(s) from ${meta.shortName}.`, 'ok');
    } catch (err) {
      onNotify(formatFriendlyAiError(err, meta.shortName), 'warn');
    } finally {
      setLoadingModels(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const key = await resolveCurrentKey();
      if (meta.requiresKey && !key) {
        throw new Error(`Please enter your ${meta.shortName} API key first.`);
      }
      if (!meta.supportsBrowserCors && !corsProxyConsent) {
        throw new Error('Enable optional CORS proxy consent below to test strict-CORS APIs in browser.');
      }
      const adapter = getAdapter(provider);
      const res = await adapter.testConnection(
        key,
        { modelId, temperature, maxTokens: 16 },
        customBaseUrl || meta.defaultBaseUrl,
        corsProxyConsent ? corsProxyUrl : undefined
      );
      setTestResult({ ok: true, text: `${res.message} · Latency: ${res.latencyMs}ms` });
      onNotify(`Connection OK (${res.latencyMs}ms).`, 'ok');
    } catch (err) {
      const msg = formatFriendlyAiError(err, meta.shortName);
      setTestResult({ ok: false, text: msg });
      onNotify(msg, 'err');
    } finally {
      setTesting(false);
    }
  };

  const handleSaveByokConfig = async () => {
    try {
      const sameProvider = provider === byok.provider;
      let encryptedFields: Partial<BYOKConfig> = sameProvider
        ? {
            encryptedKeyCipher: byok.encryptedKeyCipher,
            encryptedKeyIv: byok.encryptedKeyIv,
            encryptedKeySalt: byok.encryptedKeySalt,
            usesPassphrase: byok.usesPassphrase,
            hasKey: byok.hasKey
          }
        : {
            encryptedKeyCipher: undefined,
            encryptedKeyIv: undefined,
            encryptedKeySalt: undefined,
            usesPassphrase: false,
            hasKey: false
          };
      const typed = apiKeyInput.trim();
      if (typed) {
        const enc = await encryptApiKey(typed, passphrase);
        encryptedFields = {
          encryptedKeyCipher: enc.cipher,
          encryptedKeyIv: enc.iv,
          encryptedKeySalt: enc.salt,
          usesPassphrase: enc.usesPassphrase,
          hasKey: true
        };
      }
      if (provider === 'demo') {
        encryptedFields = {
          encryptedKeyCipher: undefined,
          encryptedKeyIv: undefined,
          encryptedKeySalt: undefined,
          usesPassphrase: false,
          hasKey: false
        };
      }

      const next: BYOKConfig = {
        provider,
        modelId: modelId.trim() || meta.defaultModelId,
        customBaseUrl: customBaseUrl.trim(),
        temperature,
        maxTokens,
        delayMs,
        corsProxyUrl: corsProxyUrl.trim(),
        corsProxyConsent,
        hasKey: Boolean(encryptedFields.hasKey),
        encryptedKeyCipher: encryptedFields.encryptedKeyCipher,
        encryptedKeyIv: encryptedFields.encryptedKeyIv,
        encryptedKeySalt: encryptedFields.encryptedKeySalt,
        usesPassphrase: encryptedFields.usesPassphrase
      };
      await onSaveByok(next, typed || undefined);
      setApiKeyInput('');
      onNotify(`Saved BYOK settings for ${meta.shortName} (${next.modelId}).`, 'ok');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save BYOK config.', 'err');
    }
  };

  const handleClearKey = async () => {
    const next: BYOKConfig = {
      ...byok,
      provider: 'demo',
      modelId: PROVIDER_CATALOG.demo.defaultModelId,
      hasKey: false,
      encryptedKeyCipher: undefined,
      encryptedKeyIv: undefined,
      encryptedKeySalt: undefined,
      usesPassphrase: false
    };
    setProvider('demo');
    setModelId(next.modelId);
    setApiKeyInput('');
    await onSaveByok(next);
    onNotify('API key wiped from local vault. Switched to Demo Mode.', 'ok');
  };

  const handleUploadCv = (slot: 'exec-cv' | 'acad-cv', file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const blob: VaultBlob = {
        id: slot,
        name: file.name,
        mimeType: file.type || 'application/pdf',
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        base64,
        updatedAt: Date.now()
      };
      await db.cvVault.put(blob);
      setCvStatus((prev) => ({
        ...prev,
        [slot === 'exec-cv' ? 'exec' : 'acad']: blob
      }));
      setProfForm((prev) => ({
        ...prev,
        [slot === 'exec-cv' ? 'execCvName' : 'acadCvName']: file.name
      }));
      onNotify(`Stored ${file.name} (${blob.sizeKb} KB) locally in IndexedDB.`, 'ok');
    };
    reader.readAsDataURL(file);
  };

  const visibleModels = freeOnly
    ? models.filter((m) => m.tier === 'free' || m.id.includes(':free'))
    : models;

  return (
    <div className="space-y-6">
      {/* Mandatory BYOK Transparency Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/80 p-4 sm:flex-row sm:items-center dark:border-teal-800 dark:bg-teal-950/40">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-[#0f2a4a] dark:text-teal-200">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#0d9488]" /> 1. Keys Never Leave Your Browser
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Zap className="h-4 w-4 text-[#0d9488]" /> 2. Works with Free-Tier APIs
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-[#0d9488]" /> 3. Zero Markup on AI Usage
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenQuickStart}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0f2a4a] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1a3f6b] dark:bg-[#0d9488]"
        >
          <Zap className="h-3.5 w-3.5" /> Free API Quick-Start (&lt;90s)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: BYOK AI Provider Router */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0f2a4a] dark:text-white">
                <KeyRound className="h-5 w-5 text-[#0d9488]" /> Plug-and-Play BYOK AI Router
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Dec 2026 Lineup · Dynamic <code className="font-mono-code">listModels()</code> · Manual Model ID Override
              </p>
            </div>
            {meta.keyPortalUrl && (
              <a
                href={meta.keyPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1.5 text-[11px] font-bold text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-200"
              >
                Get {meta.shortName} Key <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="byok-provider-select" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                AI Provider
              </label>
              <select
                id="byok-provider-select"
                value={provider}
                onChange={(e) => handleProviderChange(e.target.value as BYOKProviderId)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {Object.values(PROVIDER_CATALOG).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{meta.freeTierSummary}</p>
            </div>

            {provider !== 'demo' && (
              <>
                <div className="sm:col-span-2">
                  <label htmlFor="byok-key-input" className="mb-1 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                    <span>API Key {byok.hasKey && '(Key stored locally — enter new to replace)'}</span>
                    {meta.id === 'ollama' && <span className="font-normal text-teal-600">Optional for local</span>}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="byok-key-input"
                      type={showKey ? 'text' : 'password'}
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder={byok.hasKey ? '•••••••• (saved in local vault)' : meta.keyPlaceholder}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono-code text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((s) => !s)}
                      aria-label={showKey ? 'Hide API key' : 'Show API key'}
                      className="rounded-xl border border-slate-300 bg-slate-50 px-3 text-slate-600 hover:text-[#0f2a4a] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="byok-passphrase" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Optional Vault Passphrase (PBKDF2 AES-GCM 256-bit)
                  </label>
                  <input
                    id="byok-passphrase"
                    type="password"
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder="Leave blank for app-derived obfuscation, or set passphrase for strong encryption"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </>
            )}

            {(provider === 'custom' || provider === 'ollama' || provider === 'anthropic') && (
              <div className="sm:col-span-2">
                <label htmlFor="byok-baseurl" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Base URL
                </label>
                <input
                  id="byok-baseurl"
                  type="url"
                  value={customBaseUrl}
                  onChange={(e) => setCustomBaseUrl(e.target.value)}
                  placeholder="https://api.example.com/v1 or http://localhost:11434/v1"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono-code text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            )}

            {/* Model Discovery & Manual Override */}
            <div className="sm:col-span-2 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="byok-model-dropdown" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Model Selection (Auto-Discovered or Override)
                </label>
                <div className="flex items-center gap-3">
                  {provider === 'openrouter' && (
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                      <input
                        type="checkbox"
                        checked={freeOnly}
                        onChange={(e) => setFreeOnly(e.target.checked)}
                        className="accent-[#0d9488]"
                      />
                      Free Models Only (:free)
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={handleFetchModels}
                    disabled={loadingModels}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-[#0f2a4a] hover:border-[#0d9488] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingModels ? 'animate-spin' : ''}`} />
                    Fetch Live Models
                  </button>
                </div>
              </div>

              <select
                id="byok-model-dropdown"
                value={visibleModels.some((m) => m.id === modelId) ? modelId : '__CUSTOM__'}
                onChange={(e) => {
                  if (e.target.value !== '__CUSTOM__') setModelId(e.target.value);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {visibleModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} ({m.tier.toUpperCase()})
                  </option>
                ))}
                <option value="__CUSTOM__">Manual Model ID Override</option>
              </select>

              <div>
                <label htmlFor="byok-model-override" className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Manual Model ID Override (plug in any Day-1 model without waiting for an update)
                </label>
                <input
                  id="byok-model-override"
                  type="text"
                  value={modelId}
                  onChange={(e) => setModelId(e.target.value)}
                  placeholder="e.g. gemini-4-hydrogen or llama-3.3-70b-versatile"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono-code text-xs text-slate-900 focus:border-[#0d9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>

            {/* Sliders */}
            <div>
              <label htmlFor="byok-temp" className="mb-1 flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Temperature</span>
                <span className="font-mono-code">{temperature.toFixed(1)}</span>
              </label>
              <input
                id="byok-temp"
                type="range"
                min="0"
                max="1.2"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full accent-[#0d9488]"
              />
            </div>

            <div>
              <label htmlFor="byok-tokens" className="mb-1 flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Max Output Tokens</span>
                <span className="font-mono-code">{maxTokens}</span>
              </label>
              <input
                id="byok-tokens"
                type="range"
                min="250"
                max="1500"
                step="50"
                value={maxTokens}
                onChange={(e) => setMaxTokens(Number(e.target.value))}
                className="w-full accent-[#0d9488]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="byok-delay" className="mb-1 flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Bulk Rate-Limit Queue Delay (prevents HTTP 429)</span>
                <span className="font-mono-code">{delayMs}ms</span>
              </label>
              <input
                id="byok-delay"
                type="range"
                min="0"
                max="5000"
                step="250"
                value={delayMs}
                onChange={(e) => setDelayMs(Number(e.target.value))}
                className="w-full accent-[#0d9488]"
              />
            </div>

            {/* Optional CORS Proxy */}
            <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0f2a4a] dark:text-white">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Optional Stateless CORS Proxy (for strict-CORS APIs like Anthropic)
              </div>
              <input
                aria-label="Optional stateless CORS proxy URL"
                type="url"
                value={corsProxyUrl}
                onChange={(e) => setCorsProxyUrl(e.target.value)}
                placeholder="https://your-cloudflare-worker.workers.dev/proxy?url="
                className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono-code text-[11px] text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <label className="mt-2 flex cursor-pointer items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={corsProxyConsent}
                  onChange={(e) => setCorsProxyConsent(e.target.checked)}
                  className="accent-[#0d9488]"
                />
                I consent to forwarding my request headers in memory through my configured stateless proxy URL.
              </label>
            </div>
          </div>

          {testResult && (
            <div
              role="status"
              className={`rounded-xl border p-3 text-xs font-medium ${
                testResult.ok
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                  : 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
              }`}
            >
              {testResult.text}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={handleSaveByokConfig}
              className="rounded-xl bg-[#0d9488] px-4 py-2 text-xs font-bold text-white hover:bg-[#0f766e]"
            >
              Save BYOK Config
            </button>
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f2a4a] px-4 py-2 text-xs font-bold text-white hover:bg-[#1a3f6b] disabled:opacity-60"
            >
              <Plug className="h-3.5 w-3.5" />
              {testing ? 'Testing...' : 'Test Connection'}
            </button>
            <button
              type="button"
              onClick={handleClearKey}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-rose-400 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Clear Key
            </button>
          </div>
        </section>

        {/* Right Column: Profile, CV Vault, Guardrails & Gmail Bridge */}
        <div className="space-y-6 lg:col-span-5">
          {/* Candidate Profile & Guardrails */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-extrabold text-[#0f2a4a] dark:text-white">
              Candidate Profile &amp; Guardrails
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">Full Name</label>
                <input
                  id="prof-name"
                  type="text"
                  value={profForm.name}
                  onChange={(e) => setProfForm({ ...profForm, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="prof-email" className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">Reply-To Email</label>
                <input
                  id="prof-email"
                  type="email"
                  value={profForm.email}
                  onChange={(e) => setProfForm({ ...profForm, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="prof-phone" className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">Phone</label>
                <input
                  id="prof-phone"
                  type="text"
                  value={profForm.phone}
                  onChange={(e) => setProfForm({ ...profForm, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="prof-signoff" className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">Mandatory Sign-Off</label>
                <input
                  id="prof-signoff"
                  type="text"
                  value={profForm.signOff}
                  onChange={(e) => setProfForm({ ...profForm, signOff: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label htmlFor="prof-pitch" className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">Core 1-Line Positioning Pitch</label>
              <textarea
                id="prof-pitch"
                rows={2}
                value={profForm.pitch}
                onChange={(e) => setProfForm({ ...profForm, pitch: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="prof-forbidden" className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">Forbidden Phrases (Negative Guardrail)</label>
              <input
                id="prof-forbidden"
                type="text"
                value={profForm.forbiddenPhrases}
                onChange={(e) => setProfForm({ ...profForm, forbiddenPhrases: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            {/* Local CV Vault */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0f2a4a] dark:text-white">
                <FileUp className="h-4 w-4 text-[#0d9488]" /> Local CV Vault (Base64 in IndexedDB)
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="cursor-pointer rounded-lg border border-dashed border-slate-300 bg-white p-2.5 text-[11px] hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-900">
                  <div className="font-bold text-[#0f2a4a] dark:text-white">Executive CV (.pdf)</div>
                  <div className="mt-0.5 truncate text-slate-500">
                    {cvStatus.exec ? `${cvStatus.exec.name} (${cvStatus.exec.sizeKb} KB)` : profForm.execCvName}
                  </div>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(e) => handleUploadCv('exec-cv', e.target.files?.[0])}
                  />
                </label>
                <label className="cursor-pointer rounded-lg border border-dashed border-slate-300 bg-white p-2.5 text-[11px] hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-900">
                  <div className="font-bold text-[#0f2a4a] dark:text-white">Academic CV (.pdf)</div>
                  <div className="mt-0.5 truncate text-slate-500">
                    {cvStatus.acad ? `${cvStatus.acad.name} (${cvStatus.acad.sizeKb} KB)` : profForm.acadCvName}
                  </div>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(e) => handleUploadCv('acad-cv', e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onSaveProfile(profForm);
                  onNotify('Candidate profile & guardrails saved locally.', 'ok');
                }}
                className="rounded-xl bg-[#0f2a4a] px-4 py-2 text-xs font-bold text-white hover:bg-[#1a3f6b] dark:bg-[#0d9488]"
              >
                Save Profile
              </button>
              <button
                type="button"
                onClick={onWipeAllData}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" /> Wipe All Data
              </button>
            </div>
          </section>

          {/* Self-Hosted Gmail Bridge Wizard */}
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0f2a4a] dark:text-white">
                <Send className="h-4 w-4 text-[#0d9488]" /> Optional Self-Hosted Gmail Bridge
              </h2>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  bridge.url
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                }`}
              >
                {bridge.url ? 'Connected' : 'Draft Mode'}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
              Deploy a 40-line Google Apps Script under your own Google account to send real PDF attachments with zero OAuth burden on OMG Agent.
            </p>
            <input
              aria-label="Google Apps Script Web App URL"
              type="url"
              value={bridgeForm.url}
              onChange={(e) => setBridgeForm({ ...bridgeForm, url: e.target.value })}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-code text-[11px] text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <input
              aria-label="Optional Gmail Bridge secret token"
              type="password"
              value={bridgeForm.secret}
              onChange={(e) => setBridgeForm({ ...bridgeForm, secret: e.target.value })}
              placeholder="Optional Bridge Secret Token"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onSaveBridge(bridgeForm);
                  onNotify(bridgeForm.url ? 'Gmail Bridge URL saved.' : 'Switched to Draft Mode.', 'ok');
                }}
                className="rounded-lg bg-[#0d9488] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0f766e]"
              >
                Save Bridge
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(APPS_SCRIPT_CODE);
                  onNotify('Copied 40-line Google Apps Script to clipboard.', 'ok');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0f2a4a] hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Copy className="h-3 w-3" /> Copy Apps Script
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
