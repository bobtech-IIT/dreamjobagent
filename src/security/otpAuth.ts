import { getKv, setKv } from '../db/database';
import { verifySignedLicenseKey } from './licenseKey';

export const MAX_FREE_FETCHES = 2;

export interface OtpSession {
  email: string;
  verifiedAt: number;
  plan: 'free' | 'pro';
  freeFetchesUsed: number;
  maxFreeFetches: number;
  licenseKey?: string;
}

const SESSION_KEY = 'omg_otp_session_v2';
const QUOTA_PREFIX = 'omg_quota_v2_';
const EMAIL_BACKEND_KV = 'omg_email_backend_url';

export async function getConfiguredEmailBackend(): Promise<string> {
  const fromEnv = (
    (import.meta.env.VITE_EMAIL_BACKEND_URL as string | undefined) ||
    (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
    ''
  ).trim();
  if (fromEnv) return fromEnv;
  return (await getKv<string>(EMAIL_BACKEND_KV, '')).trim();
}

export async function setConfiguredEmailBackend(url: string): Promise<void> {
  await setKv(EMAIL_BACKEND_KV, url.trim());
}

export async function getOtpSession(): Promise<OtpSession | null> {
  return getKv<OtpSession | null>(SESSION_KEY, null);
}

export async function signOutOtpSession(): Promise<void> {
  await setKv(SESSION_KEY, null);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim().toLowerCase());
}

function isAppsScriptUrl(url: string): boolean {
  return /script\.google\.com\/macros/i.test(url);
}

/**
 * Sends a REAL 6-digit OTP to the exact email entered by the user.
 * Zero fake OTPs — requires either a live Google Apps Script Web App URL or Cloudflare Worker URL.
 */
export async function requestEmailOtp(
  emailInput: string,
  overrideUrl?: string
): Promise<{ ok: boolean; needsBackend?: boolean; message: string }> {
  const email = emailInput.trim().toLowerCase();
  if (!isValidEmail(email)) {
    return { ok: false, message: 'Please enter a valid email address.' };
  }

  const endpoint = (overrideUrl || (await getConfiguredEmailBackend())).trim();
  if (!endpoint) {
    return {
      ok: false,
      needsBackend: true,
      message:
        'Real email delivery is not connected yet. GitHub Pages is static and cannot send emails by itself. Connect your free 60-second Google Apps Script URL below to send real OTPs directly from Gmail.'
    };
  }

  try {
    const res = isAppsScriptUrl(endpoint)
      ? await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'send_otp', email })
        })
      : await fetch(`${endpoint.replace(/\/$/, '')}/api/auth/send-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });

    const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, message: data.error || 'Email server could not send OTP.' };
    }
    return {
      ok: true,
      message: `Real 6-digit OTP emailed to ${email}. Check Inbox / Spam.`
    };
  } catch (err) {
    return {
      ok: false,
      message: `Could not reach email backend: ${err instanceof Error ? err.message : 'Network error'}`
    };
  }
}

/**
 * Verifies the 6-digit OTP directly against the live backend (zero fake local bypass).
 */
export async function verifyEmailOtp(
  emailInput: string,
  otpInput: string,
  overrideUrl?: string
): Promise<{ ok: boolean; session?: OtpSession; error?: string }> {
  const email = emailInput.trim().toLowerCase();
  const otp = otpInput.trim();
  if (!isValidEmail(email) || otp.length !== 6) {
    return { ok: false, error: 'Enter the exact 6-digit OTP received in your email.' };
  }

  const endpoint = (overrideUrl || (await getConfiguredEmailBackend())).trim();
  if (!endpoint) {
    return {
      ok: false,
      error: 'No live email backend connected. Connect your Google Apps Script URL first.'
    };
  }

  try {
    const res = isAppsScriptUrl(endpoint)
      ? await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'verify_otp', email, otp })
        })
      : await fetch(`${endpoint.replace(/\/$/, '')}/api/auth/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, otp })
        });

    const data = (await res.json()) as { ok?: boolean; error?: string; freeFetchesUsed?: number };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Invalid or expired OTP code.' };
    }

    const used = data.freeFetchesUsed ?? (await getKv<number>(`${QUOTA_PREFIX}${email}`, 0));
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
    return { ok: true, session };
  } catch (err) {
    return {
      ok: false,
      error: `Verification failed: ${err instanceof Error ? err.message : 'Network error'}`
    };
  }
}

/**
 * Emails the real Prompt Engineering Guide PDF + OMG200 coupon via the live backend.
 */
export async function sendPromptGuideEmail(
  emailInput: string,
  overrideUrl?: string
): Promise<{ ok: boolean; needsBackend?: boolean; message: string }> {
  const email = emailInput.trim().toLowerCase();
  if (!isValidEmail(email)) {
    return { ok: false, message: 'Please enter a valid email address.' };
  }

  const endpoint = (overrideUrl || (await getConfiguredEmailBackend())).trim();
  if (!endpoint) {
    return {
      ok: false,
      needsBackend: true,
      message:
        'Live email backend not connected yet — download the PDF directly below, or connect your free Google Apps Script mailer URL to enable automatic inbox delivery.'
    };
  }

  try {
    const res = isAppsScriptUrl(endpoint)
      ? await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'send_prompt_guide', email })
        })
      : await fetch(`${endpoint.replace(/\/$/, '')}/api/leads/send-guide`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });

    const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, message: data.error || 'Could not send guide email.' };
    }
    return {
      ok: true,
      message: `Prompt Engineering Guide PDF + coupon OMG200 emailed to ${email}.`
    };
  } catch (err) {
    return {
      ok: false,
      message: `Failed to reach email backend: ${err instanceof Error ? err.message : 'Network error'}`
    };
  }
}

export async function consumeFreeFetchQuota(session: OtpSession): Promise<{
  allowed: boolean;
  session: OtpSession;
}> {
  if (session.plan === 'pro') return { allowed: true, session };
  if (session.freeFetchesUsed >= session.maxFreeFetches) {
    return { allowed: false, session };
  }
  const updated: OtpSession = {
    ...session,
    freeFetchesUsed: session.freeFetchesUsed + 1
  };
  await setKv(`${QUOTA_PREFIX}${session.email}`, updated.freeFetchesUsed);
  await setKv(SESSION_KEY, updated);
  return { allowed: true, session: updated };
}

export async function activateProSession(
  session: OtpSession,
  licenseKey: string
): Promise<{ ok: boolean; session?: OtpSession; error?: string }> {
  const clean = licenseKey.trim().toUpperCase();
  if (!verifySignedLicenseKey(clean)) {
    return {
      ok: false,
      error:
        'Invalid license key. Check your Topmate purchase email for your signed key (format: OMG-XXXX-XXXX-XXXX).'
    };
  }
  const updated: OtpSession = {
    ...session,
    plan: 'pro',
    licenseKey: clean
  };
  await setKv(`omg_pro_${session.email}`, clean);
  await setKv(SESSION_KEY, updated);
  return { ok: true, session: updated };
}
