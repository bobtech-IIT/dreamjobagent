import Dexie, { type Table } from 'dexie';
import type {
  SentRecord,
  LinkedInContact,
  VaultBlob,
  CandidateProfile,
  BYOKConfig,
  GmailBridgeConfig,
  LicenseState
} from '../types';

export interface KeyValueEntry {
  key: string;
  value: unknown;
}

class OmgAgentDatabase extends Dexie {
  sentRecords!: Table<SentRecord, string>;
  contacts!: Table<LinkedInContact, string>;
  cvVault!: Table<VaultBlob, string>;
  kv!: Table<KeyValueEntry, string>;

  constructor() {
    super('omg_agent_local_db_v1');
    this.version(1).stores({
      sentRecords: 'id, company, status, createdAt',
      contacts: 'id, company, status, asked',
      cvVault: 'id',
      kv: 'key'
    });
  }
}

export const db = new OmgAgentDatabase();

export const DEFAULT_PROFILE: CandidateProfile = {
  name: 'Alex Morgan',
  email: 'alex.morgan@example.com',
  phone: '+91 98000 00000',
  execCvName: 'Alex_Morgan_Executive_GTM_CV.pdf',
  acadCvName: 'Alex_Morgan_Academic_Research_CV.pdf',
  pitch:
    '12+ years leading enterprise GTM, AI workflow automation, and regional P&L growth across global SaaS and technology teams.',
  forbiddenPhrases: 'synergy, rockstar, ninja, guru',
  signOff: 'Warm regards,'
};

export const DEFAULT_BYOK_CONFIG: BYOKConfig = {
  provider: 'demo',
  modelId: 'deterministic-template-v1',
  customBaseUrl: '',
  temperature: 0.4,
  maxTokens: 650,
  delayMs: 1500,
  corsProxyUrl: '',
  corsProxyConsent: false,
  hasKey: false
};

export const DEFAULT_LICENSE: LicenseState = {
  activated: true,
  licenseKey: 'DEMO-PREVIEW-MODE',
  mode: 'demo',
  deviceCount: 1,
  maxDevices: 3,
  onboardingDismissed: false,
  planLabel: 'Demo Preview (₹999/- One-Time License)'
};

export async function getKv<T>(key: string, fallback: T): Promise<T> {
  try {
    const row = await db.kv.get(key);
    return row ? (row.value as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function setKv<T>(key: string, value: T): Promise<void> {
  await db.kv.put({ key, value });
}

export async function loadGmailBridge(): Promise<GmailBridgeConfig> {
  return getKv<GmailBridgeConfig>('gmail_bridge', { url: '', secret: '' });
}

export async function saveGmailBridge(cfg: GmailBridgeConfig): Promise<void> {
  await setKv('gmail_bridge', cfg);
}

/**
 * DPDP Act 2023 Right to Erasure:
 * Permanently wipes all CRM rows, sent logs, CV PDFs, encrypted API keys, and settings from this browser.
 */
export async function wipeAllLocalData(): Promise<void> {
  await db.transaction('rw', [db.sentRecords, db.contacts, db.cvVault, db.kv], async () => {
    await db.sentRecords.clear();
    await db.contacts.clear();
    await db.cvVault.clear();
    await db.kv.clear();
  });
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {
    // Ignore restricted storage contexts
  }
}
