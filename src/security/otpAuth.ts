import { getKv, setKv } from '../db/database';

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
const PENDING_OTP_PREFIX = 'omg_pending_otp_v2_';

export async function getOtpSession(): Promise<OtpSession | null> {
  return getKv<OtpSession | null>(SESSION_KEY, null);
}

export async function signOutOtpSession(): Promise<void> {
  await setKv(SESSION_KEY, null);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim().toLowerCase());
}

/**
 * Generates a 6-digit OTP and dispatches via configured backend worker (if set),
 * OR provides a transparent Preview Sandbox OTP when running on static GitHub Pages.
 */
export async function requestEmailOtp(
  emailInput: string,
  apiBaseUrl?: string
): Promise<{ ok: boolean; mode: 'live' | 'preview'; message: string; previewOtp?: string }> {
  const email = emailInput.trim().toLowerCase();
  if (!isValidEmail(email)) {
    return { ok: false, mode: 'preview', message: 'Please enter a valid email address.' };
  }

  const base = (apiBaseUrl || (import.meta.env.VITE_API_BASE_URL as string | undefined) || '').trim();
  if (base) {
    try {
      const res = await fetch(`${base.replace(/\/$/, '')}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string; previewCode?: string };
      if (res.ok && data.ok) {
        if (data.previewCode) {
          await setKv(`${PENDING_OTP_PREFIX}${email}`, {
            code: data.previewCode,
            expiresAt: Date.now() + 10 * 60_000
          });
          return {
            ok: true,
            mode: 'preview',
            message: `OTP generated for ${email}`,
            previewOtp: data.previewCode
          };
        }
        return { ok: true, mode: 'live', message: data.message || `6-digit OTP sent to ${email}.` };
      }
      return { ok: false, mode: 'live', message: data.error || 'Could not send OTP email.' };
    } catch {
      return { ok: false, mode: 'live', message: 'Auth server unreachable. Check your connection.' };
    }
  }

  // Static preview mode (GitHub Pages without live email worker)
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  const code = String(100000 + (buf[0] % 900000));
  await setKv(`${PENDING_OTP_PREFIX}${email}`, {
    code,
    expiresAt: Date.now() + 10 * 60_000
  });
  return {
    ok: true,
    mode: 'preview',
    message: `Preview OTP created for ${email} (connect Cloudflare Worker + Resend for live inbox delivery).`,
    previewOtp: code
  };
}

export async function verifyEmailOtp(
  emailInput: string,
  otpInput: string,
  apiBaseUrl?: string
): Promise<{ ok: boolean; session?: OtpSession; error?: string }> {
  const email = emailInput.trim().toLowerCase();
  const otp = otpInput.trim();
  if (!isValidEmail(email) || otp.length !== 6) {
    return { ok: false, error: 'Enter the 6-digit OTP sent to your email.' };
  }

  const base = (apiBaseUrl || (import.meta.env.VITE_API_BASE_URL as string | undefined) || '').trim();
  if (base) {
    try {
      const res = await fetch(`${base.replace(/\/$/, '')}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp })
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; freeFetchesUsed?: number };
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || 'Invalid or expired OTP.' };
      }
      const savedPro = await getKv<string>(`omg_pro_${email}`, '');
      const session: OtpSession = {
        email,
        verifiedAt: Date.now(),
        plan: savedPro ? 'pro' : 'free',
        freeFetchesUsed: data.freeFetchesUsed ?? 0,
        maxFreeFetches: MAX_FREE_FETCHES,
        licenseKey: savedPro || undefined
      };
      await setKv(SESSION_KEY, session);
      return { ok: true, session };
    } catch {
      return { ok: false, error: 'Could not reach verification server.' };
    }
  }

  const pending = await getKv<{ code: string; expiresAt: number } | null>(
    `${PENDING_OTP_PREFIX}${email}`,
    null
  );
  if (!pending || Date.now() > pending.expiresAt || pending.code !== otp) {
    return { ok: false, error: 'Invalid or expired OTP code. Please request a new one.' };
  }
  await setKv(`${PENDING_OTP_PREFIX}${email}`, null);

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
  return { ok: true, session };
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
  if (!/^OMG-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(clean)) {
    return { ok: false, error: 'Enter a valid license key (format: OMG-XXXX-XXXX-XXXX).' };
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
