import type {
  AIProviderAdapter,
  BYOKProviderId,
  ConnectionTestResult,
  ModelDescriptor
} from '../types';
import { PROVIDER_CATALOG } from './catalog';

export class ProviderHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ProviderHttpError';
    this.status = status;
  }
}

export function formatFriendlyAiError(err: unknown, providerName: string): string {
  if (err instanceof ProviderHttpError) {
    if (err.status === 401 || err.status === 403) {
      return `Invalid API key for ${providerName} (HTTP ${err.status}) — check your key in BYOK & Rules.`;
    }
    if (err.status === 429) {
      return `Free-tier rate limit reached on ${providerName} (HTTP 429) — pausing with exponential backoff or switch to Groq / OpenRouter :free.`;
    }
    if (err.status === 404) {
      return `Model or endpoint not found on ${providerName} (HTTP 404) — verify your Model ID override or Base URL.`;
    }
    return `${providerName} returned HTTP ${err.status}: ${err.message}`;
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (err instanceof Error && err.name === 'AbortError') {
    return `${providerName} timed out after 12s. Click "Fetch Live Models" to pick an active model ID for your API key.`;
  }
  if (/failed to fetch|networkerror|cors/i.test(msg)) {
    return `Network / CORS blocked connecting to ${providerName}. Check your connection (or enable the optional CORS proxy for strict-CORS APIs like Anthropic). Falling back cleanly.`;
  }
  return msg;
}

function createTimeoutSignal(ms: number, parent?: AbortSignal): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  if (parent) {
    if (parent.aborted) controller.abort();
    else parent.addEventListener('abort', () => controller.abort(), { once: true });
  }
  return {
    signal: controller.signal,
    cleanup: () => clearTimeout(timer)
  };
}

function buildProxiedUrl(targetUrl: string, corsProxyUrl?: string): string {
  const proxy = (corsProxyUrl || '').trim();
  if (!proxy) return targetUrl;
  const sep = proxy.endsWith('?') || proxy.endsWith('/') ? '' : '?url=';
  return `${proxy}${sep}${encodeURIComponent(targetUrl)}`;
}

/**
 * Deterministic Offline Demo Mode Adapter (₹0 forever, zero external calls).
 */
export const demoAdapter: AIProviderAdapter = {
  id: 'demo',
  displayName: 'Demo / Offline Engine',
  requiresKey: false,
  supportsBrowserCors: true,

  async listModels() {
    return PROVIDER_CATALOG.demo.recommendedModels;
  },

  async testConnection(_apiKey, options) {
    return {
      ok: true,
      latencyMs: 2,
      message: 'Deterministic Offline Demo Engine ready (₹0 cost, zero external calls).',
      modelUsed: options.modelId || 'deterministic-template-v1'
    };
  },

  async generateCompletion(prompt) {
    // Extract basic context cleanly for deterministic template output
    const matchCompany = prompt.match(/Company:\s*([^\n,]+)/i)?.[1]?.trim() || 'Target Company';
    const matchRole = prompt.match(/Role:\s*([^\n,]+)/i)?.[1]?.trim() || 'Senior Role';
    const matchReq = prompt.match(/ReqID:\s*([^\n,]+)/i)?.[1]?.trim() || 'Open Role';
    const matchInsider = prompt.match(/Insider:\s*([^\n,]+)/i)?.[1]?.trim() || 'there';
    const firstName = matchInsider.split(/\s+/)[0] || 'there';

    return JSON.stringify({
      insiderTitle: 'Hiring Manager / Functional Lead',
      emailBody: `Subject: ${matchRole} (${matchReq}) — Referral Inquiry\n\nHi ${firstName},\n\nI noticed the ${matchRole} (${matchReq}) opening at ${matchCompany} and wanted to reach out briefly regarding a referral or pointer to the hiring team.\n\nHappy to share my 1-page tailored CV and a crisp 2-line summary so it takes under 15 seconds.\n\nWarm regards,\nCandidate`,
      linkedinNote: `Hi ${firstName}, interested in ${matchRole} at ${matchCompany} (Job ID: ${matchReq}). Would be grateful for a referral — happy to share my CV right over!`
    });
  }
};

/**
 * Google AI Studio (Gemini) Adapter — supports Gemini Helium, 4 Hydrogen, 3.8 Flash, 3.5 Flash-Lite, Gemma 4, Carbon & Neon.
 */
export const geminiAdapter: AIProviderAdapter = {
  id: 'gemini',
  displayName: 'Google AI Studio (Gemini)',
  requiresKey: true,
  supportsBrowserCors: true,

  async listModels(apiKey, baseUrl, corsProxyUrl) {
    if (!apiKey.trim()) return PROVIDER_CATALOG.gemini.recommendedModels;
    const base = (baseUrl || PROVIDER_CATALOG.gemini.defaultBaseUrl).replace(/\/$/, '');
    const url = buildProxiedUrl(`${base}/models?key=${encodeURIComponent(apiKey.trim())}`, corsProxyUrl);
    const res = await fetch(url);
    if (!res.ok) throw new ProviderHttpError(res.status, res.statusText);
    const data = (await res.json()) as { models?: Array<{ name?: string; displayName?: string; supportedGenerationMethods?: string[] }> };
    const live = (data.models || [])
      .filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent'))
      .map((m): ModelDescriptor => {
        const id = (m.name || '').replace(/^models\//, '');
        const isPaid = /carbon|neon|ultra|pro-exp/i.test(id);
        return {
          id,
          label: m.displayName || id,
          tier: isPaid ? 'paid' : 'free'
        };
      })
      .filter((m) => m.id.length > 0);
    return live.length > 0 ? live : PROVIDER_CATALOG.gemini.recommendedModels;
  },

  async testConnection(apiKey, options, baseUrl, corsProxyUrl): Promise<ConnectionTestResult> {
    const start = performance.now();
    const { signal, cleanup } = createTimeoutSignal(12000, options.signal);
    try {
      // Fast key validation + live model check via GET /models
      const base = (baseUrl || PROVIDER_CATALOG.gemini.defaultBaseUrl).replace(/\/$/, '');
      const listUrl = buildProxiedUrl(`${base}/models?key=${encodeURIComponent(apiKey.trim())}`, corsProxyUrl);
      const listRes = await fetch(listUrl, { signal });
      if (!listRes.ok) throw new ProviderHttpError(listRes.status, listRes.statusText);
      const listData = (await listRes.json()) as { models?: Array<{ name?: string }> };
      const availableIds = (listData.models || []).map((m) => (m.name || '').replace(/^models\//, '')).filter(Boolean);

      if (availableIds.length > 0 && !availableIds.includes(options.modelId)) {
        const suggested = availableIds.find((id) => /flash|gemini-2|gemini-1\.5/i.test(id)) || availableIds[0];
        return {
          ok: true,
          latencyMs: Math.round(performance.now() - start),
          message: `API Key is VALID! Note: "${options.modelId}" isn't on your key — click "Fetch Live Models" and pick e.g. "${suggested}".`,
          modelUsed: suggested
        };
      }

      await this.generateCompletion(
        'Respond with the single word: OK',
        apiKey,
        { ...options, maxTokens: 16, jsonMode: false, signal },
        baseUrl,
        corsProxyUrl
      );
      return {
        ok: true,
        latencyMs: Math.round(performance.now() - start),
        message: `Connected to Google AI Studio (${options.modelId}).`,
        modelUsed: options.modelId
      };
    } finally {
      cleanup();
    }
  },

  async generateCompletion(prompt, apiKey, options, baseUrl, corsProxyUrl) {
    const base = (baseUrl || PROVIDER_CATALOG.gemini.defaultBaseUrl).replace(/\/$/, '');
    const requestedModel = options.modelId || PROVIDER_CATALOG.gemini.defaultModelId;
    const { signal, cleanup } = createTimeoutSignal(25000, options.signal);

    const callModel = async (model: string) => {
      const url = buildProxiedUrl(
        `${base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
        corsProxyUrl
      );
      const body: Record<string, unknown> = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: options.temperature ?? 0.4,
          maxOutputTokens: options.maxTokens ?? 650,
          ...(options.jsonMode ? { responseMimeType: 'application/json' } : {})
        }
      };
      if (options.systemPrompt) {
        body.systemInstruction = { parts: [{ text: options.systemPrompt }] };
      }
      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal
      });
    };

    try {
      let res = await callModel(requestedModel);
      // Auto-resolve to a live available Flash model if the configured model ID returns 404
      if (res.status === 404) {
        const liveModels = await this.listModels(apiKey, baseUrl, corsProxyUrl);
        const fallback =
          liveModels.find((m) => /flash/i.test(m.id) && !/thinking|vision/i.test(m.id))?.id ||
          liveModels[0]?.id;
        if (fallback && fallback !== requestedModel) {
          res = await callModel(fallback);
        }
      }
      if (!res.ok) throw new ProviderHttpError(res.status, res.statusText);
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!text) throw new Error('Gemini returned an empty response.');
      return text;
    } finally {
      cleanup();
    }
  }
};

/**
 * Factory for OpenAI-compatible REST endpoints:
 * Groq Cloud, OpenRouter, Ollama / LM Studio, OpenAI, DeepSeek, and Custom Base URL.
 */
function createOpenAICompatibleAdapter(id: BYOKProviderId): AIProviderAdapter {
  const meta = PROVIDER_CATALOG[id];
  return {
    id,
    displayName: meta.name,
    requiresKey: meta.requiresKey,
    supportsBrowserCors: meta.supportsBrowserCors,

    async listModels(apiKey, baseUrl, corsProxyUrl) {
      const base = (baseUrl || meta.defaultBaseUrl).replace(/\/$/, '');
      if (!base) return meta.recommendedModels;
      if (meta.requiresKey && !apiKey.trim()) return meta.recommendedModels;

      const headers: Record<string, string> = {};
      if (apiKey.trim()) headers.Authorization = `Bearer ${apiKey.trim()}`;
      if (id === 'openrouter') {
        headers['HTTP-Referer'] = window.location.origin;
        headers['X-Title'] = 'OMG Agent (BYOK)';
      }

      const res = await fetch(buildProxiedUrl(`${base}/models`, corsProxyUrl), { headers });
      if (!res.ok) throw new ProviderHttpError(res.status, res.statusText);
      const data = (await res.json()) as { data?: Array<{ id?: string; name?: string }> };
      const models = (data.data || [])
        .map((m): ModelDescriptor => {
          const mid = m.id || '';
          const tier: 'free' | 'paid' | 'local' =
            id === 'ollama'
              ? 'local'
              : id === 'groq' || mid.includes(':free')
                ? 'free'
                : 'paid';
          return {
            id: mid,
            label: m.name || mid,
            tier
          };
        })
        .filter((m) => m.id.length > 0);
      return models.length > 0 ? models : meta.recommendedModels;
    },

    async testConnection(apiKey, options, baseUrl, corsProxyUrl): Promise<ConnectionTestResult> {
      const start = performance.now();
      const { signal, cleanup } = createTimeoutSignal(12000, options.signal);
      try {
        await this.generateCompletion(
          'Reply with OK.',
          apiKey,
          { ...options, maxTokens: 16, jsonMode: false, signal },
          baseUrl,
          corsProxyUrl
        );
        return {
          ok: true,
          latencyMs: Math.round(performance.now() - start),
          message: `Connected to ${meta.shortName} (${options.modelId}).`,
          modelUsed: options.modelId
        };
      } finally {
        cleanup();
      }
    },

    async generateCompletion(prompt, apiKey, options, baseUrl, corsProxyUrl) {
      const base = (baseUrl || meta.defaultBaseUrl).replace(/\/$/, '');
      if (!base) throw new Error('Please configure a Base URL for this endpoint.');

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKey.trim()) headers.Authorization = `Bearer ${apiKey.trim()}`;
      if (id === 'openrouter') {
        headers['HTTP-Referer'] = window.location.origin;
        headers['X-Title'] = 'OMG Agent (BYOK)';
      }

      const messages: Array<{ role: string; content: string }> = [];
      if (options.systemPrompt) messages.push({ role: 'system', content: options.systemPrompt });
      messages.push({ role: 'user', content: prompt });

      const body: Record<string, unknown> = {
        model: options.modelId || meta.defaultModelId,
        messages,
        temperature: options.temperature ?? 0.4,
        max_tokens: options.maxTokens ?? 650
      };
      if (options.jsonMode && id !== 'ollama') {
        body.response_format = { type: 'json_object' };
      }

      const res = await fetch(buildProxiedUrl(`${base}/chat/completions`, corsProxyUrl), {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: options.signal
      });
      if (!res.ok) throw new ProviderHttpError(res.status, res.statusText);
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content || '';
      if (!text) throw new Error(`${meta.shortName} returned an empty completion.`);
      return text;
    }
  };
}

/**
 * Anthropic Claude Adapter — supports optional stateless CORS proxy pass-through.
 */
export const anthropicAdapter: AIProviderAdapter = {
  id: 'anthropic',
  displayName: 'Anthropic Claude',
  requiresKey: true,
  supportsBrowserCors: false,

  async listModels() {
    return PROVIDER_CATALOG.anthropic.recommendedModels;
  },

  async testConnection(apiKey, options, baseUrl, corsProxyUrl) {
    const start = performance.now();
    await this.generateCompletion(
      'Reply with OK.',
      apiKey,
      { ...options, maxTokens: 16, jsonMode: false },
      baseUrl,
      corsProxyUrl
    );
    return {
      ok: true,
      latencyMs: Math.round(performance.now() - start),
      message: `Connected to Anthropic Claude (${options.modelId}).`,
      modelUsed: options.modelId
    };
  },

  async generateCompletion(prompt, apiKey, options, baseUrl, corsProxyUrl) {
    const base = (baseUrl || PROVIDER_CATALOG.anthropic.defaultBaseUrl).replace(/\/$/, '');
    const url = buildProxiedUrl(`${base}/messages`, corsProxyUrl);
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey.trim(),
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: options.modelId || PROVIDER_CATALOG.anthropic.defaultModelId,
        max_tokens: options.maxTokens ?? 650,
        temperature: options.temperature ?? 0.4,
        system: options.systemPrompt,
        messages: [{ role: 'user', content: prompt }]
      }),
      signal: options.signal
    });
    if (!res.ok) throw new ProviderHttpError(res.status, res.statusText);
    const data = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const text = data.content?.find((c) => c.type === 'text')?.text || '';
    if (!text) throw new Error('Anthropic returned an empty response.');
    return text;
  }
};

export const ADAPTER_REGISTRY: Record<BYOKProviderId, AIProviderAdapter> = {
  demo: demoAdapter,
  gemini: geminiAdapter,
  groq: createOpenAICompatibleAdapter('groq'),
  openrouter: createOpenAICompatibleAdapter('openrouter'),
  ollama: createOpenAICompatibleAdapter('ollama'),
  openai: createOpenAICompatibleAdapter('openai'),
  anthropic: anthropicAdapter,
  deepseek: createOpenAICompatibleAdapter('deepseek'),
  custom: createOpenAICompatibleAdapter('custom')
};

export function getAdapter(provider: BYOKProviderId): AIProviderAdapter {
  return ADAPTER_REGISTRY[provider] || demoAdapter;
}
