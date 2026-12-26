export type AppView =
  | 'dashboard'
  | 'ingest'
  | 'linkedin'
  | 'sent'
  | 'settings'
  | 'about'
  | 'privacy'
  | 'terms'
  | 'refund'
  | 'checkout';

export type CareerTrack =
  | 'Corporate / Executive'
  | 'Professor of Practice'
  | 'PhD / Research';

export type ApplicationMode = 'already_applied' | 'not_applied';

export type OutreachStatus = 'live' | 'delivered' | 'retried' | 'queued' | 'dropped';

export interface CandidateProfile {
  name: string;
  email: string;
  phone: string;
  execCvName: string;
  acadCvName: string;
  pitch: string;
  forbiddenPhrases: string;
  signOff: string;
}

export interface SentRecord {
  id: string;
  company: string;
  domain: string;
  role: string;
  reqId: string;
  insider: string;
  insiderTitle: string;
  activeEmail: string;
  pattern: string;
  attempts: number;
  status: OutreachStatus;
  statusNote: string;
  bouncedEmails: string[];
  linkedin: string;
  mode: ApplicationMode;
  track: CareerTrack;
  cvFile: string;
  emailBody: string;
  linkedinNote: string;
  source?: string;
  createdAt: number;
}

export interface LinkedInContact {
  id: string;
  company: string;
  name: string;
  title: string;
  location: string;
  mutuals: number;
  status: 'Top Shortlist' | 'Backup' | 'Pool';
  role: string;
  asked: 'Yes' | 'No';
  msgA: string;
  msgB: string;
  email: string;
  jobLink: string;
  profileUrl: string;
  response: string;
}

export type BYOKProviderId =
  | 'demo'
  | 'gemini'
  | 'groq'
  | 'openrouter'
  | 'ollama'
  | 'openai'
  | 'anthropic'
  | 'deepseek'
  | 'custom';

export interface BYOKConfig {
  provider: BYOKProviderId;
  modelId: string;
  customBaseUrl: string;
  temperature: number;
  maxTokens: number;
  delayMs: number;
  corsProxyUrl: string;
  corsProxyConsent: boolean;
  encryptedKeyCipher?: string;
  encryptedKeyIv?: string;
  encryptedKeySalt?: string;
  usesPassphrase?: boolean;
  hasKey: boolean;
}

export interface VaultBlob {
  id: string; // 'exec-cv' | 'acad-cv'
  name: string;
  mimeType: string;
  sizeKb: number;
  base64: string;
  updatedAt: number;
}

export interface GmailBridgeConfig {
  url: string;
  secret: string;
}

export interface LicenseState {
  activated: boolean;
  licenseKey: string;
  mode: 'demo' | 'licensed';
  deviceCount: number;
  maxDevices: number;
  consentTimestamp?: string;
  onboardingDismissed: boolean;
  planLabel: string;
}

export interface ModelDescriptor {
  id: string;
  label: string;
  tier: 'free' | 'paid' | 'local';
  contextWindow?: string;
}

export interface CompletionOptions {
  modelId: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  jsonMode?: boolean;
  signal?: AbortSignal;
}

export interface ConnectionTestResult {
  ok: boolean;
  latencyMs: number;
  message: string;
  modelUsed: string;
}

export interface AIProviderAdapter {
  readonly id: BYOKProviderId;
  readonly displayName: string;
  readonly requiresKey: boolean;
  readonly supportsBrowserCors: boolean;
  listModels(apiKey: string, baseUrl?: string, corsProxyUrl?: string): Promise<ModelDescriptor[]>;
  testConnection(apiKey: string, options: CompletionOptions, baseUrl?: string, corsProxyUrl?: string): Promise<ConnectionTestResult>;
  generateCompletion(prompt: string, apiKey: string, options: CompletionOptions, baseUrl?: string, corsProxyUrl?: string): Promise<string>;
}
