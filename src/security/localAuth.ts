import { getKv, setKv } from '../db/database';

export interface LocalUserAccount {
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
  displayName?: string;
}

export interface AuthSession {
  email: string;
  displayName: string;
  isDemo: boolean;
  loggedInAt: string;
}

export const DEMO_EMAIL = 'demo@omgagent.app';
export const DEMO_PASSWORD = 'DreamJob2026!';

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPassword(password: string, saltHex: string): Promise<string> {
  const data = new TextEncoder().encode(`${saltHex}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return toHex(new Uint8Array(digest));
}

export async function registerLocalAccount(
  emailRaw: string,
  password: string,
  displayName?: string
): Promise<{ ok: boolean; error?: string; session?: AuthSession }> {
  const email = emailRaw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid Email ID.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const accounts = await getKv<Record<string, LocalUserAccount>>('local_accounts', {});
  if (accounts[email]) {
    return { ok: false, error: 'An account with this Email ID already exists on this device. Please Sign In.' };
  }

  const salt = toHex(crypto.getRandomValues(new Uint8Array(12)));
  const passwordHash = await hashPassword(password, salt);
  accounts[email] = {
    email,
    passwordHash,
    salt,
    displayName: displayName?.trim() || email.split('@')[0],
    createdAt: new Date().toISOString()
  };
  await setKv('local_accounts', accounts);

  const session: AuthSession = {
    email,
    displayName: accounts[email].displayName || 'User',
    isDemo: false,
    loggedInAt: new Date().toISOString()
  };
  await setKv('auth_session', session);
  return { ok: true, session };
}

export async function signInLocalAccount(
  emailRaw: string,
  password: string
): Promise<{ ok: boolean; error?: string; session?: AuthSession }> {
  const email = emailRaw.trim().toLowerCase();
  if (!email || !password) {
    return { ok: false, error: 'Please enter both Email ID and Password.' };
  }

  // Built-in instant demo account for evaluators & showcase
  if (email === DEMO_EMAIL && password === DEMO_PASSWORD) {
    const session: AuthSession = {
      email: DEMO_EMAIL,
      displayName: 'Demo Workspace',
      isDemo: true,
      loggedInAt: new Date().toISOString()
    };
    await setKv('auth_session', session);
    return { ok: true, session };
  }

  const accounts = await getKv<Record<string, LocalUserAccount>>('local_accounts', {});
  const acct = accounts[email];
  if (!acct) {
    return {
      ok: false,
      error: 'No local account found for this Email ID. Switch to "Create Account" or use Instant Demo Login.'
    };
  }

  const candidateHash = await hashPassword(password, acct.salt);
  if (candidateHash !== acct.passwordHash) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }

  const session: AuthSession = {
    email: acct.email,
    displayName: acct.displayName || email.split('@')[0],
    isDemo: false,
    loggedInAt: new Date().toISOString()
  };
  await setKv('auth_session', session);
  return { ok: true, session };
}

export async function getActiveSession(): Promise<AuthSession | null> {
  return getKv<AuthSession | null>('auth_session', null);
}

export async function signOutLocalAccount(): Promise<void> {
  await setKv('auth_session', null);
}
