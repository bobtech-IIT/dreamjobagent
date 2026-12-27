import { useEffect, useState, useCallback } from 'react';
import { Header } from './components/Layout/Header';
import { Footer } from './components/Layout/Footer';
import { OnboardingModal } from './components/Legal/OnboardingModal';
import { LegalPages } from './components/Legal/LegalPages';
import { PaywallModal } from './components/Legal/PaywallModal';
import { SettingsView } from './components/BYOK/SettingsView';
import { QuickStartDrawer } from './components/BYOK/QuickStartDrawer';
import { DashboardView } from './components/Modules/DashboardView';
import { IngestView } from './components/Modules/IngestView';
import { LinkedInCrmView } from './components/Modules/LinkedInCrmView';
import { SentLogView } from './components/Modules/SentLogView';
import { HomeLoginScreen } from './components/Auth/HomeLoginScreen';
import {
  getOtpSession,
  signOutOtpSession,
  consumeFreeFetchQuota,
  activateProSession,
  type OtpSession
} from './security/otpAuth';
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
  const [session, setSession] = useState<OtpSession | null>(null);
  const [records, setRecords] = useState<SentRecord[]>([]);
  const [contacts, setContacts] = useState<LinkedInContact[]>([]);
  const [inspectId, setInspectId] = useState<string | null>(null);
  const [quickStartOpen, setQuickStartOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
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
      const [savedByok, savedLic, savedDark, savedProf, savedBridge, savedSession, dbRecs, dbContacts] =
        await Promise.all([
          getKv<BYOKConfig>('byok_config', DEFAULT_BYOK_CONFIG),
          getKv<LicenseState>('license_state', DEFAULT_LICENSE),
          getKv<boolean>('dark_mode', false),
          getKv<CandidateProfile>('candidate_profile', DEFAULT_PROFILE),
          loadGmailBridge(),
          getOtpSession(),
          db.sentRecords.orderBy('createdAt').reverse().toArray(),
          db.contacts.toArray()
        ]);

      // Start fresh users with a clean workspace (no fake demo rows mixed with real contacts).
      // Users can click "Load Sample" on Dashboard anytime to explore sample data.
      let syncedProfile = savedProf;
      if (savedSession && (savedProf.email === DEFAULT_PROFILE.email || !savedProf.email)) {
        const derivedName = savedSession.email
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());
        syncedProfile = {
          ...savedProf,
          name: derivedName || 'Candidate',
          email: savedSession.email
        };
      }

      setByok(savedByok);
      setLicense(savedLic);
      setDarkMode(savedDark);
      setProfile(syncedProfile);
      setBridge(savedBridge);
      setSession(savedSession);
      setRecords(dbRecs);
      setContacts(dbContacts);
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
        ? `${updated.company}: 3 bounces hit — switched to LinkedIn fallback.`
        : `${updated.company}: Try #${updated.attempts} (${updated.activeEmail}).`,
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
    notify(`Switched provider to ${meta.shortName}. Paste your key to activate.`, 'ok');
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
    notify('Consent recorded locally.', 'ok');
  };

  const handleConsumeFetch = async (): Promise<boolean> => {
    if (!session) return false;
    const res = await consumeFreeFetchQuota(session);
    setSession(res.session);
    if (!res.allowed) {
      setPaywallOpen(true);
      notify('Free limit reached (2/2). Upgrade to ₹999 Lifetime for unlimited searches.', 'warn');
      return false;
    }
    return true;
  };

  const handleActivateKey = async (key: string) => {
    if (!session) return { ok: false, error: 'Sign in first.' };
    const res = await activateProSession(session, key);
    if (res.ok && res.session) {
      setSession(res.session);
      notify('Lifetime Pro unlocked! Unlimited Top-3 referral searches active.', 'ok');
    }
    return { ok: res.ok, error: res.error };
  };

  const handleSignOut = async () => {
    await signOutOtpSession();
    setSession(null);
    navigate('dashboard');
    notify('Signed out cleanly.', 'ok');
  };

  const handleWipeAllData = async () => {
    await wipeAllLocalData();
    const freshRecs = buildInitialSentRecords(DEFAULT_PROFILE);
    const freshContacts = buildInitialContacts();
    setByok(DEFAULT_BYOK_CONFIG);
    setProfile(DEFAULT_PROFILE);
    setBridge({ url: '', secret: '' });
    setSession(null);
    setRecords(freshRecs);
    setContacts(freshContacts);
    setLicense({ ...DEFAULT_LICENSE, onboardingDismissed: false });
    notify('All local data & keys wiped cleanly.', 'ok');
    navigate('dashboard');
  };

  const shortlistCount = contacts.filter((c) => c.status === 'Top Shortlist').length;
  const isLegalRoute = ['about', 'privacy', 'terms', 'refund', 'checkout'].includes(view);

  if (!hydrated) return null;

  // MANDATORY LOGIN GATE: Main app & Setup Guide PDF are strictly inaccessible before Email OTP verification.
  if (!session && !isLegalRoute) {
    return (
      <HomeLoginScreen
        onAuthenticated={async (newSession) => {
          setSession(newSession);
          // Sync signed-in email/name into Candidate Profile so "Alex Morgan" never leaks
          if (profile.email === DEFAULT_PROFILE.email || !profile.email) {
            const derivedName = newSession.email
              .split('@')[0]
              .replace(/[._-]+/g, ' ')
              .replace(/\b\w/g, (c) => c.toUpperCase());
            const updatedProf = {
              ...profile,
              name: derivedName || 'Candidate',
              email: newSession.email
            };
            setProfile(updatedProf);
            await setKv('candidate_profile', updatedProf);
          }
          navigate('ingest');
          notify(
            `Welcome, ${newSession.email}! You have ${Math.max(0, newSession.maxFreeFetches - newSession.freeFetchesUsed)} free referral searches.`,
            'ok'
          );
        }}
        onNavigateLegal={navigate}
      />
    );
  }

  // Signed-out legal view (clean minimal layout, no app chrome or Setup Guide leak)
  if (!session && isLegalRoute) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f8fafc] text-[#1e293b] dark:bg-[#0b1120] dark:text-slate-100">
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6">
          <LegalPages
            view={view as 'about' | 'privacy' | 'terms' | 'refund' | 'checkout'}
            license={license}
            onBack={() => navigate('dashboard')}
            onNavigate={navigate}
            onWipeAllData={handleWipeAllData}
            onRecordCheckoutConsent={handleRecordConsent}
          />
        </main>
      </div>
    );
  }

  const activeSession = session!;
  const freeRemaining = Math.max(0, activeSession.maxFreeFetches - activeSession.freeFetchesUsed);

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-[#1e293b] dark:bg-[#0b1120] dark:text-slate-100">
      <Header
        activeView={view}
        onNavigate={navigate}
        session={activeSession}
        darkMode={darkMode}
        onToggleDark={handleToggleDark}
        onExportXlsx={handleExportXlsx}
        onOpenPaywall={() => setPaywallOpen(true)}
        onSignOut={handleSignOut}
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
            onActivateLicenseKey={handleActivateKey}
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
            freeRemaining={freeRemaining}
            isPro={activeSession.plan === 'pro'}
            onConsumeFetch={handleConsumeFetch}
            onAddRecords={handleAddRecords}
            onBulkSaveContacts={handleBulkImportContacts}
            onOpenSettings={() => navigate('settings')}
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
            onOpenHome={handleSignOut}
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

      <PaywallModal
        open={paywallOpen}
        email={activeSession.email}
        used={activeSession.freeFetchesUsed}
        max={activeSession.maxFreeFetches}
        onClose={() => setPaywallOpen(false)}
        onActivateKey={handleActivateKey}
      />

      {hydrated && (
        <OnboardingModal
          open={!license.onboardingDismissed && (view === 'ingest' || view === 'dashboard')}
          onAcknowledge={handleOnboardingAck}
        />
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-16 right-4 z-50 max-w-sm rounded-xl border px-4 py-3 text-xs font-semibold text-white shadow-xl ${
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
