import { getKv, setKv } from '../db/database';
import { MAX_FREE_FETCHES, type OtpSession } from './otpAuth';

const GOOGLE_CLIENT_ID_KV = 'omg_google_client_id';
const SESSION_KEY = 'omg_otp_session_v2';
const QUOTA_PREFIX = 'omg_quota_v2_';

export async function getConfiguredGoogleClientId(): Promise<string> {
  const fromEnv = ((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || '').trim();
  if (fromEnv) return fromEnv;
  return (await getKv<string>(GOOGLE_CLIENT_ID_KV, '')).trim();
}

export async function setConfiguredGoogleClientId(clientId: string): Promise<void> {
  await setKv(GOOGLE_CLIENT_ID_KV, clientId.trim());
}

export interface GoogleJwtPayload {
  email: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  sub?: string;
}

/**
 * Decodes Google Identity Services ID token (JWT) payload cleanly in the browser.
 * Google signs & issues this token inside the official Sign-In with Google popup.
 */
export function decodeGoogleJwt(credential: string): GoogleJwtPayload {
  const parts = credential.split('.');
  if (parts.length < 2) {
    throw new Error('Invalid Google credential token.');
  }
  const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const json = atob(padded);
  return JSON.parse(json) as GoogleJwtPayload;
}

export async function createSessionFromGoogleJwt(credential: string): Promise<OtpSession> {
  const payload = decodeGoogleJwt(credential);
  const email = (payload.email || '').trim().toLowerCase();
  if (!email) {
    throw new Error('Google account did not return a verified email address.');
  }
  const used = await getKv<number>(`${QUOTA_PREFIX}${email}`, 0);
  const savedPro = await getKv<string>(`omg_pro_${email}`, '');
  const session: OtpSession = {
    email,
    verifiedAt: Date.now(),
    plan: savedPro ? 'pro' : 'free',
    freeFetchesUsed: used,
    maxFreeFetches: MAX_FREE_FETCHES,
    licenseKey: savedPro || undefined
  };
  await setKv(SESSION_KEY, session);
  return session;
}
