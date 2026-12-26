import type { BYOKConfig, BYOKProviderId, ModelDescriptor } from '../types';

export interface ProviderMeta {
  id: BYOKProviderId;
  name: string;
  shortName: string;
  requiresKey: boolean;
  supportsBrowserCors: boolean;
  defaultBaseUrl: string;
  keyPortalUrl?: string;
  keyPlaceholder: string;
  freeTierSummary: string;
  defaultModelId: string;
  recommendedModels: ModelDescriptor[];
}

export const PROVIDER_CATALOG: Record<BYOKProviderId, ProviderMeta> = {
  demo: {
    id: 'demo',
    name: 'Demo / Offline Mode (No Key Needed)',
    shortName: 'Demo',
    requiresKey: false,
    supportsBrowserCors: true,
    defaultBaseUrl: '',
    keyPlaceholder: 'No API key required',
    freeTierSummary: '₹0 forever — deterministic rule-based template engine.',
    defaultModelId: 'deterministic-template-v1',
    recommendedModels: [
      { id: 'deterministic-template-v1', label: 'Deterministic Template Engine (Offline)', tier: 'free' }
    ]
  },
  gemini: {
    id: 'gemini',
    name: 'Google AI Studio (Gemini)',
    shortName: 'Gemini',
    requiresKey: true,
    supportsBrowserCors: true,
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    keyPortalUrl: 'https://aistudio.google.com/apikey',
    keyPlaceholder: 'AIzaSy...',
    freeTierSummary: 'Generous free tier (no card required for 4 Hydrogen, 3.8 Flash, 3.5 Flash-Lite & Gemma 4).',
    defaultModelId: 'gemini-4-hydrogen',
    recommendedModels: [
      { id: 'gemini-helium', label: 'Gemini Helium', tier: 'free', contextWindow: '1M' },
      { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', tier: 'free', contextWindow: '1M' },
      { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash', tier: 'free', contextWindow: '1M' },
      { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', tier: 'free', contextWindow: '1M' },
      { id: 'gemma-4-27b-it', label: 'Gemma 4', tier: 'free', contextWindow: '128K' },
      { id: 'gemini-carbon', label: 'Gemini Carbon (Paid Flagship)', tier: 'paid', contextWindow: '2M' },
      { id: 'gemini-neon', label: 'Gemini Neon (Paid Flagship)', tier: 'paid', contextWindow: '2M' }
    ]
  },
  groq: {
    id: 'groq',
    name: 'Groq Cloud (Ultra-Fast Free Tier)',
    shortName: 'Groq',
    requiresKey: true,
    supportsBrowserCors: true,
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    keyPortalUrl: 'https://console.groq.com/keys',
    keyPlaceholder: 'gsk_...',
    freeTierSummary: 'Free developer tier with ultra-fast token speed (<1s drafts).',
    defaultModelId: 'llama-3.3-70b-versatile',
    recommendedModels: [
      { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile', tier: 'free', contextWindow: '128K' },
      { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant', tier: 'free', contextWindow: '128K' },
      { id: 'qwen-qwq-32b', label: 'Qwen 32B', tier: 'free', contextWindow: '128K' }
    ]
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter (:free + 200+ Models)',
    shortName: 'OpenRouter',
    requiresKey: true,
    supportsBrowserCors: true,
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    keyPortalUrl: 'https://openrouter.ai/keys',
    keyPlaceholder: 'sk-or-v1-...',
    freeTierSummary: 'Multiple zero-cost :free models with one key; filter by Free Models Only.',
    defaultModelId: 'meta-llama/llama-3.3-70b-instruct:free',
    recommendedModels: [
      { id: 'meta-llama/llama-3.3-70b-instruct:free', label: 'Llama 3.3 70B (:free)', tier: 'free' },
      { id: 'google/gemma-4-27b-it:free', label: 'Gemma 4 27B (:free)', tier: 'free' },
      { id: 'deepseek/deepseek-r1:free', label: 'DeepSeek R1 (:free)', tier: 'free' }
    ]
  },
  ollama: {
    id: 'ollama',
    name: 'Local LLM (Ollama / LM Studio)',
    shortName: 'Local',
    requiresKey: false,
    supportsBrowserCors: true,
    defaultBaseUrl: 'http://localhost:11434/v1',
    keyPlaceholder: 'No key required (local)',
    freeTierSummary: '100% free, offline, and air-gapped — zero external API calls.',
    defaultModelId: 'llama3.2',
    recommendedModels: [
      { id: 'llama3.2', label: 'Llama 3.2 (Local)', tier: 'local' },
      { id: 'gemma4', label: 'Gemma 4 (Local)', tier: 'local' },
      { id: 'qwen2.5', label: 'Qwen 2.5 (Local)', tier: 'local' },
      { id: 'mistral', label: 'Mistral (Local)', tier: 'local' }
    ]
  },
  openai: {
    id: 'openai',
    name: 'OpenAI (Paid BYOK)',
    shortName: 'OpenAI',
    requiresKey: true,
    supportsBrowserCors: true,
    defaultBaseUrl: 'https://api.openai.com/v1',
    keyPortalUrl: 'https://platform.openai.com/api-keys',
    keyPlaceholder: 'sk-proj-...',
    freeTierSummary: 'Pay-as-you-go directly to OpenAI at wholesale API rates (zero markup).',
    defaultModelId: 'gpt-4o-mini',
    recommendedModels: [
      { id: 'gpt-4o-mini', label: 'GPT-4o mini', tier: 'paid' },
      { id: 'gpt-4o', label: 'GPT-4o', tier: 'paid' }
    ]
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic Claude (Paid BYOK)',
    shortName: 'Claude',
    requiresKey: true,
    supportsBrowserCors: false,
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    keyPortalUrl: 'https://console.anthropic.com/settings/keys',
    keyPlaceholder: 'sk-ant-...',
    freeTierSummary: 'Strict browser CORS — enable optional stateless CORS proxy pass-through with consent.',
    defaultModelId: 'claude-3-5-sonnet-latest',
    recommendedModels: [
      { id: 'claude-3-5-sonnet-latest', label: 'Claude 3.5 Sonnet', tier: 'paid' },
      { id: 'claude-3-5-haiku-latest', label: 'Claude 3.5 Haiku', tier: 'paid' }
    ]
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek (Paid BYOK)',
    shortName: 'DeepSeek',
    requiresKey: true,
    supportsBrowserCors: true,
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    keyPortalUrl: 'https://platform.deepseek.com/api_keys',
    keyPlaceholder: 'sk-...',
    freeTierSummary: 'Low-cost wholesale API rates directly from DeepSeek.',
    defaultModelId: 'deepseek-chat',
    recommendedModels: [
      { id: 'deepseek-chat', label: 'DeepSeek Chat (V3)', tier: 'paid' },
      { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner (R1)', tier: 'paid' }
    ]
  },
  custom: {
    id: 'custom',
    name: 'Custom OpenAI-Compatible Endpoint',
    shortName: 'Custom',
    requiresKey: false,
    supportsBrowserCors: true,
    defaultBaseUrl: '',
    keyPlaceholder: 'Optional API key...',
    freeTierSummary: 'Connect any future OpenAI-compatible Base URL + Model ID + API Key.',
    defaultModelId: '',
    recommendedModels: []
  }
};

export function getActiveModelDisplayLabel(byok: BYOKConfig): {
  label: string;
  tone: 'demo' | 'live' | 'local';
} {
  if (byok.provider === 'demo') {
    return { label: 'Mode: Demo (Add Free Key)', tone: 'demo' };
  }
  if (byok.provider === 'ollama') {
    return { label: `AI: ${byok.modelId || 'Ollama'} (Local)`, tone: 'local' };
  }
  const meta = PROVIDER_CATALOG[byok.provider];
  if (meta.requiresKey && !byok.hasKey) {
    return { label: 'Mode: Demo (Add Free Key)', tone: 'demo' };
  }
  const modelMeta = meta.recommendedModels.find((m) => m.id === byok.modelId);
  const niceName = modelMeta ? modelMeta.label : byok.modelId || meta.shortName;
  const isFree =
    (modelMeta && modelMeta.tier === 'free') ||
    (byok.modelId && byok.modelId.includes(':free'));
  return {
    label: `AI: ${niceName}${isFree ? ' (Free)' : ''}`,
    tone: 'live'
  };
}
