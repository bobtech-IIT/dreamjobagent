import { useEffect, useState, useCallback } from 'react';
import { Header } from './components/Layout/Header';
import { Footer } from './components/Layout/Footer';
import { OnboardingModal } from './components/Legal/OnboardingModal';
import { LegalPages } from './components/Legal/LegalPages';
import { SettingsView } from './components/BYOK/SettingsView';
import { QuickStartDrawer } from './components/BYOK/QuickStartDrawer';
import { DashboardView } from './components/Modules/DashboardView';
import { IngestView } from './components/Modules/IngestView';
import { LinkedInCrmView } from './components/Modules/LinkedInCrmView';
import { SentLogView } from './components/Modules/SentLogView';
import { HomeLoginScreen } from './components/Auth/HomeLoginScreen';
import {
  db,
  DEFAULT_BYOK_CONFIG,
  DEFAULT_LICENSE,
  DEFAULT_PROFILE,
  getKv,
  setKv,
  loadGmailBridge,
  saveGmailBridge,
  wipeAllLocalData
} from './db/database';
import {
  buildInitialContacts,
  buildInitialSentRecords,
  fetchPublicRepoSampleJobs
} from './data/publicRepoData';
import {
  applyBounceRetry,
  buildCorporateEmailPatterns,
  buildPlainTextEmail,
  buildLinkedInNote
} from './utils/emailPatterns';
import { exportContactsToXlsx } from './utils/excelSync';
import { PROVIDER_CATALOG } from './ai/catalog';
import type {
  AppView,
  BYOKConfig,
  BYOKProviderId,
  CandidateProfile,
  GmailBridgeConfig,
  LicenseState,
  LinkedInContact,
  SentRecord
} from './types';

function parseHashView(): AppView {
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  const valid: AppView[] = [
    'dashboard',
    'ingest',
    'linkedin',
    'sent',
    'settings',
    'about',
    'privacy',
    'terms',
    'refund',
    'checkout'
  ];
  return valid.includes(hash as AppView) ? (hash as AppView) : 'dashboard';
}

export default function App() {
  const [view, setView] = useState<AppView>(parseHashView);
  const [darkMode, setDarkMode] = useState(false);
  const [byok, setByok] = useState<BYOKConfig>(DEFAULT_BYOK_CONFIG);
  const [profile, setProfile] = useState<CandidateProfile>(DEFAULT_PROFILE);
  const [bridge, setBridge] = useState<GmailBridgeConfig>({ url: '', secret: '' });
  const [license, setLicense] = useState<LicenseState>(DEFAULT_LICENSE);
  const [records, setRecords] = useState<SentRecord[]>([]);
  const [contacts, setContacts] = useState<LinkedInContact[]>([]);
  const [inspectId, setInspectId] = useState<string | null>(null);
  const [quickStartOpen, setQuickStartOpen] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [enteredApp, setEnteredApp] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: 'ok' | 'warn' | 'err' } | null>(null);

  const notify = useCallback((msg: string, tone: 'ok' | 'warn' | 'err' = 'ok') => {
    setToast({ msg, tone });
    setTimeout(() => setToast((cur) => (cur?.msg === msg ? null : cur)), 3400);
  }, []);

  const navigate = useCallback((next: AppView) => {
    setView(next);
    window.location.hash = next === 'dashboard' ? '' : `#/${next}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHash = () => setView(parseHashView());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    (async () => {
      const [savedByok, savedLic, savedDark, savedProf, savedBridge, dbRecs, dbContacts] =
        await Promise.all([
          getKv<BYOKConfig>('byok_config', DEFAULT_BYOK_CONFIG),
          getKv<LicenseState>('license_state', DEFAULT_LICENSE),
          getKv<boolean>('dark_mode', false),
          getKv<CandidateProfile>('candidate_profile', DEFAULT_PROFILE),
          loadGmailBridge(),
          db.sentRecords.orderBy('createdAt').reverse().toArray(),
          db.contacts.toArray()
        ]);

      let initialRecs = dbRecs;
      if (initialRecs.length === 0) {
        initialRecs = buildInitialSentRecords(savedProf);
        await db.sentRecords.bulkPut(initialRecs);
      }

      let initialContacts = dbContacts;
      if (initialContacts.length === 0) {
        initialContacts = buildInitialContacts();
        await db.contacts.bulkPut(initialContacts);
      }

      setByok(savedByok);
      setLicense(savedLic);
      setDarkMode(savedDark);
      setProfile(savedProf);
      setBridge(savedBridge);
      setRecords(initialRecs);
      setContacts(initialContacts);
      setHydrated(true);
    })();
  }, []);

  const handleToggleDark = async () => {
    const next = !darkMode;
    setDarkMode(next);
    await setKv('dark_mode', next);
  };

  const handleSaveByok = async (next: BYOKConfig) => {
    setByok(next);
    await setKv('byok_config', next);
  };

  const handleSaveProfile = async (next: CandidateProfile) => {
    setProfile(next);
    await setKv('candidate_profile', next);
  };

  const handleSaveBridge = async (next: GmailBridgeConfig) => {
    setBridge(next);
    await saveGmailBridge(next);
  };

  const handleAddRecords = async (newRecs: SentRecord[]) => {
    await db.sentRecords.bulkPut(newRecs);
    setRecords((prev) => [...newRecs, ...prev]);
  };

  const handleBounceRetry = async (id: string) => {
    const target = records.find((r) => r.id === id);
    if (!target) return;
    const updated = applyBounceRetry(target);
    await db.sentRecords.put(updated);
    setRecords((prev) => prev.map((r) => (r.id === id ? updated : r)));
    notify(
      updated.status === 'dropped'
        ? `${updated.company}: 3 bounces hit — switched to LinkedIn-Only fallback.`
        : `${updated.company}: promoted Try #${updated.attempts} (${updated.activeEmail}).`,
      updated.status === 'dropped' ? 'err' : 'warn'
    );
  };

  const handleToggleLive = async (id: string) => {
    const target = records.find((r) => r.id === id);
    if (!target) return;
    const updated: SentRecord =
      target.status === 'live'
        ? { ...target, status: target.attempts > 1 ? 'retried' : 'delivered', statusNote: 'Delivered' }
        : { ...target, status: 'live', statusNote: 'Confirmed Live Inbox (Reply / OOO)' };
    await db.sentRecords.put(updated);
    setRecords((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };

  const handleDeleteRecord = async (id: string) => {
    await db.sentRecords.delete(id);
    setRecords((prev) => prev.filter((r) => r.id !== id));
    notify('Removed record from log.', 'ok');
  };

  const handleAddContact = async (c: LinkedInContact) => {
    await db.contacts.put(c);
    setContacts((prev) => [c, ...prev]);
  };

  const handleUpdateContact = async (c: LinkedInContact) => {
    await db.contacts.put(c);
    setContacts((prev) => prev.map((x) => (x.id === c.id ? c : x)));
  };

  const handleBulkImportContacts = async (list: LinkedInContact[]) => {
    await db.contacts.bulkPut(list);
    setContacts((prev) => [...list, ...prev]);
  };

  const handleLoadPublicRepoBatch = async () => {
    setLoadingSample(true);
    try {
      const sampleJobs = await fetchPublicRepoSampleJobs();
      const created: SentRecord[] = sampleJobs.map((j, idx) => {
        const patterns = buildCorporateEmailPatterns('Alex Lead', j.domain);
        const base: SentRecord = {
          id: `pub-${Date.now()}-${idx}`,
          company: j.company,
          domain: j.domain,
          role: j.role,
          reqId: j.reqId,
          insider: 'Alex Lead',
          insiderTitle: 'Hiring Manager / Growth Lead',
          activeEmail: patterns[0].email,
          pattern: patterns[0].pattern,
          attempts: 1,
          status: 'queued',
          statusNote: 'Sample Draft (Public Repo)',
          bouncedEmails: [],
          linkedin: '',
          mode: 'not_applied',
          track: 'Corporate / Executive',
          cvFile: profile.execCvName,
          emailBody: '',
          linkedinNote: '',
          source: j.source,
          createdAt: Date.now() - idx * 100
        };
        base.emailBody = buildPlainTextEmail(base, profile);
        base.linkedinNote = buildLinkedInNote(base, profile);
        return base;
      });
      await handleAddRecords(created);
      notify(`Loaded ${created.length} roles from ${sampleJobs[0]?.source || 'Public Repo'}.`, 'ok');
    } finally {
      setLoadingSample(false);
    }
  };

  const handleExportXlsx = () => {
    exportContactsToXlsx(contacts);
    notify(`Exported ${contacts.length} contacts in 14-column .xlsx format.`, 'ok');
  };

  // Clear stale encrypted key fields whenever switching to a different provider (prevents HTTP 401 key mismatch)
  const handleQuickStartSelect = async (providerId: BYOKProviderId) => {
    const meta = PROVIDER_CATALOG[providerId];
    const switchingProvider = providerId !== byok.provider;
    const next: BYOKConfig = {
      ...byok,
      provider: providerId,
      modelId: meta.defaultModelId,
      customBaseUrl: meta.defaultBaseUrl,
      ...(switchingProvider
        ? {
            hasKey: false,
            encryptedKeyCipher: undefined,
            encryptedKeyIv: undefined,
            encryptedKeySalt: undefined,
            usesPassphrase: false
          }
        : {})
    };
    await handleSaveByok(next);
    navigate('settings');
    notify(`Switched provider to ${meta.shortName}. Paste your free API key to activate.`, 'ok');
  };

  const handleOnboardingAck = async (mode: 'demo' | 'setup') => {
    const updated: LicenseState = { ...license, onboardingDismissed: true };
    setLicense(updated);
    await setKv('license_state', updated);
    if (mode === 'setup') navigate('settings');
  };

  const handleRecordConsent = async (timestamp: string, keyInput?: string) => {
    const updated: LicenseState = {
      ...license,
      consentTimestamp: timestamp,
      licenseKey: keyInput ? keyInput.toUpperCase() : license.licenseKey,
      mode: keyInput ? 'licensed' : license.mode
    };
    setLicense(updated);
    await setKv('license_state', updated);
    notify('Pre-checkout BYOK consent recorded locally.', 'ok');
  };

  const handleWipeAllData = async () => {
    await wipeAllLocalData();
    const freshRecs = buildInitialSentRecords(DEFAULT_PROFILE);
    const freshContacts = buildInitialContacts();
    setByok(DEFAULT_BYOK_CONFIG);
    setProfile(DEFAULT_PROFILE);
    setBridge({ url: '', secret: '' });
    setRecords(freshRecs);
    setContacts(freshContacts);
    setLicense({ ...DEFAULT_LICENSE, onboardingDismissed: false });
    notify('IndexedDB & encrypted keys wiped — showing clean demo defaults.', 'ok');
    navigate('dashboard');
  };

  const shortlistCount = contacts.filter((c) => c.status === 'Top Shortlist').length;
  const isLegalRoute = ['about', 'privacy', 'terms', 'refund', 'checkout'].includes(view);

  if (hydrated && !enteredApp && view === 'dashboard') {
    return (
      <HomeLoginScreen
        onEnterApp={(target = 'dashboard') => {
          setEnteredApp(true);
          navigate(target);
        }}
        onNavigate={(next) => {
          setEnteredApp(true);
          navigate(next);
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-[#1e293b] dark:bg-[#0b1120] dark:text-slate-100">
      <Header
        activeView={view}
        onNavigate={navigate}
        byok={byok}
        darkMode={darkMode}
        onToggleDark={handleToggleDark}
        onExportXlsx={handleExportXlsx}
        sentCount={records.length}
        shortlistCount={shortlistCount}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:py-8">
        {isLegalRoute ? (
          <LegalPages
            view={view as 'about' | 'privacy' | 'terms' | 'refund' | 'checkout'}
            license={license}
            onBack={() => navigate('dashboard')}
            onNavigate={navigate}
            onWipeAllData={handleWipeAllData}
            onRecordCheckoutConsent={handleRecordConsent}
          />
        ) : view === 'settings' ? (
          <SettingsView
            byok={byok}
            profile={profile}
            bridge={bridge}
            onSaveByok={handleSaveByok}
            onSaveProfile={handleSaveProfile}
            onSaveBridge={handleSaveBridge}
            onOpenQuickStart={() => setQuickStartOpen(true)}
            onWipeAllData={handleWipeAllData}
            onNotify={notify}
          />
        ) : view === 'ingest' ? (
          <IngestView
            profile={profile}
            byok={byok}
            onAddRecords={handleAddRecords}
            onBulkSaveContacts={handleBulkImportContacts}
            onNotify={notify}
            onInspectRecord={(id) => {
              setInspectId(id);
              navigate('sent');
            }}
          />
        ) : view === 'linkedin' ? (
          <LinkedInCrmView
            contacts={contacts}
            profile={profile}
            onAddContact={handleAddContact}
            onUpdateContact={handleUpdateContact}
            onBulkImport={handleBulkImportContacts}
            onExportXlsx={handleExportXlsx}
            onNotify={notify}
          />
        ) : view === 'sent' ? (
          <SentLogView
            records={records}
            profile={profile}
            onBounceRetry={handleBounceRetry}
            onToggleLive={handleToggleLive}
            onDelete={handleDeleteRecord}
            inspectId={inspectId}
            onSetInspectId={setInspectId}
            onNotify={notify}
          />
        ) : (
          <DashboardView
            profile={profile}
            records={records}
            darkMode={darkMode}
            onNavigate={navigate}
            onLoadPublicRepoBatch={handleLoadPublicRepoBatch}
            onOpenHome={() => {
              setEnteredApp(false);
              navigate('dashboard');
            }}
            loadingSample={loadingSample}
          />
        )}
      </main>

      <Footer
        onNavigate={navigate}
        onOpenQuickStart={() => setQuickStartOpen(true)}
      />

      <QuickStartDrawer
        open={quickStartOpen}
        onClose={() => setQuickStartOpen(false)}
        onSelectProvider={handleQuickStartSelect}
      />

      {hydrated && (
        <OnboardingModal
          open={!license.onboardingDismissed && view === 'dashboard'}
          onAcknowledge={handleOnboardingAck}
        />
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 max-w-sm rounded-xl border px-4 py-3 text-xs font-semibold text-white shadow-xl ${
            toast.tone === 'err'
              ? 'border-rose-400 bg-rose-900'
              : toast.tone === 'warn'
                ? 'border-amber-400 bg-amber-900'
                : 'border-teal-300 bg-[#0f2a4a]'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
