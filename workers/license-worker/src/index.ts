/**
 * OMG Agent v2.0 — Production Backend Worker (Cloudflare Workers)
 * Endpoints:
 *   POST /api/auth/send-otp        (sends 6-digit OTP to the exact email via Resend)
 *   POST /api/auth/verify-otp      (verifies OTP, returns session & free-tier quota)
 *   POST /api/leads/verify-email   (RFC syntax + disposable check + live DNS MX verification)
 *   POST /api/webhooks/:platform   (razorpay | gumroad | topmate | cosmofeed | lemonsqueezy)
 *   POST /api/licenses/activate    (max 3 devices per ₹999/- key)
 *   POST /api/licenses/reset       (self-service device reset)
 */

export interface Env {
  LICENSES_KV: KVNamespace;
  RESEND_API_KEY?: string;
  OTP_FROM_EMAIL?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  GUMROAD_PING_SECRET?: string;
  LEMON_SQUEEZY_SECRET?: string;
  COSMOFEED_SECRET?: string;
  TOPMATE_SECRET?: string;
}

type Platform = 'razorpay' | 'gumroad' | 'topmate' | 'cosmofeed' | 'lemonsqueezy';

interface LicenseRecord {
  key: string;
  platform: Platform;
  email: string;
  orderId: string;
  consentTimestamp?: string;
  createdAt: string;
  devices: string[];
  maxDevices: number;
}

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  '10minutemail.com',
  'temp-mail.org',
  'yopmail.com',
  'trashmail.com'
]);

function generateLicenseKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const pick = (i: number) => chars[bytes[i] % chars.length];
  return `OMG-${pick(0)}${pick(1)}${pick(2)}${pick(3)}-${pick(4)}${pick(5)}${pick(6)}${pick(7)}-${pick(8)}${pick(9)}${pick(10)}${pick(11)}`;
}

function generateOtp(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return String(100000 + (bytes[0] % 900000));
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'POST, OPTIONS'
    }
  });
}

async function checkMxRecord(domain: string): Promise<{ hasMx: boolean; records: string[] }> {
  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`,
      { headers: { Accept: 'application/dns-json' } }
    );
    if (!res.ok) return { hasMx: false, records: [] };
    const data = (await res.json()) as { Answer?: Array<{ data?: string }> };
    const records = (data.Answer || []).map((a) => String(a.data || '')).filter(Boolean);
    return { hasMx: records.length > 0, records };
  } catch {
    return { hasMx: false, records: [] };
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') return json({ ok: true });
    const url = new URL(request.url);

    // 1. Send Email OTP
    if (request.method === 'POST' && url.pathname === '/api/auth/send-otp') {
      const body = (await request.json().catch(() => ({}))) as { email?: string };
      const email = (body.email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ ok: false, error: 'Please enter a valid email address.' }, 400);
      }

      const otp = generateOtp();
      await env.LICENSES_KV.put(`otp:${email}`, otp, { expirationTtl: 600 });

      if (env.RESEND_API_KEY) {
        const from = env.OTP_FROM_EMAIL || 'OMG Agent <noreply@omgagent.app>';
        const mailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from,
            to: [email],
            subject: `Your OMG Agent Login OTP: ${otp}`,
            html: `<p>Your one-time login code for <strong>OMG Agent</strong> is:</p><h2 style="letter-spacing:4px;color:#0f2a4a;">${otp}</h2><p>Valid for 10 minutes. Never share this code.</p>`
          })
        });
        if (!mailRes.ok) {
          return json({ ok: false, error: 'Failed to dispatch OTP email. Try again shortly.' }, 502);
        }
        return json({ ok: true, sentVia: 'email', message: `OTP sent to ${email}` });
      }

      return json({
        ok: true,
        sentVia: 'dev',
        message: 'Email provider not configured; OTP generated in KV.',
        previewCode: otp
      });
    }

    // 2. Verify Email OTP & Return Quota
    if (request.method === 'POST' && url.pathname === '/api/auth/verify-otp') {
      const body = (await request.json().catch(() => ({}))) as { email?: string; otp?: string };
      const email = (body.email || '').trim().toLowerCase();
      const otp = (body.otp || '').trim();
      const saved = await env.LICENSES_KV.get(`otp:${email}`);
      if (!saved || saved !== otp) {
        return json({ ok: false, error: 'Invalid or expired OTP code.' }, 401);
      }
      await env.LICENSES_KV.delete(`otp:${email}`);
      const usedRaw = await env.LICENSES_KV.get(`quota:${email}`);
      const freeFetchesUsed = Number(usedRaw || 0);
      return json({
        ok: true,
        email,
        freeFetchesUsed,
        maxFreeFetches: 2
      });
    }

    // 3. Backend Email Verification (Syntax + Disposable + Live DNS MX)
    if (request.method === 'POST' && url.pathname === '/api/leads/verify-email') {
      const body = (await request.json().catch(() => ({}))) as { email?: string };
      const email = (body.email || '').trim().toLowerCase();
      const syntaxOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!syntaxOk) {
        return json({ ok: false, email, status: 'invalid', reason: 'Invalid email syntax' });
      }
      const domain = email.split('@')[1];
      if (DISPOSABLE_DOMAINS.has(domain)) {
        return json({ ok: false, email, status: 'invalid', reason: 'Disposable domain rejected' });
      }
      const mx = await checkMxRecord(domain);
      return json({
        ok: mx.hasMx,
        email,
        domain,
        hasMx: mx.hasMx,
        mxRecords: mx.records.slice(0, 2),
        status: mx.hasMx ? 'mx_verified' : 'unverified',
        reason: mx.hasMx ? 'Mail server (MX) active' : 'No MX record found for domain'
      });
    }

    // 4. Unified Webhook-to-License-Key Issuance
    const webhookMatch = url.pathname.match(/^\/api\/webhooks\/(razorpay|gumroad|topmate|cosmofeed|lemonsqueezy)$/);
    if (request.method === 'POST' && webhookMatch) {
      const platform = webhookMatch[1] as Platform;
      const rawBody = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const email = String(
        rawBody.email ||
          (rawBody.data as Record<string, unknown> | undefined)?.user_email ||
          (rawBody.payload as { payment?: { entity?: { email?: string } } } | undefined)?.payment?.entity?.email ||
          ''
      ).trim();
      const orderId = String(
        rawBody.order_id ||
          rawBody.sale_id ||
          (rawBody.data as Record<string, unknown> | undefined)?.id ||
          `ord-${Date.now()}`
      ).trim();
      if (!email) return json({ ok: false, error: 'Missing buyer email in webhook payload' }, 400);

      const key = generateLicenseKey();
      const record: LicenseRecord = {
        key,
        platform,
        email,
        orderId,
        consentTimestamp: String(rawBody.consent_timestamp || new Date().toISOString()),
        createdAt: new Date().toISOString(),
        devices: [],
        maxDevices: 3
      };
      await env.LICENSES_KV.put(`lic:${key}`, JSON.stringify(record));
      return json({ ok: true, licenseKey: key, platform, hsnSacCode: '998314' });
    }

    // 5. License Activation (max 3 devices)
    if (request.method === 'POST' && url.pathname === '/api/licenses/activate') {
      const body = (await request.json().catch(() => ({}))) as { licenseKey?: string; deviceId?: string };
      const key = (body.licenseKey || '').trim().toUpperCase();
      const deviceId = (body.deviceId || '').trim();
      if (!key || !deviceId) return json({ ok: false, error: 'licenseKey and deviceId required' }, 400);
      const raw = await env.LICENSES_KV.get(`lic:${key}`);
      if (!raw) return json({ ok: false, error: 'Invalid license key' }, 404);
      const record = JSON.parse(raw) as LicenseRecord;
      if (!record.devices.includes(deviceId)) {
        if (record.devices.length >= record.maxDevices) {
          return json({ ok: false, error: `Max ${record.maxDevices} device activations reached.` }, 409);
        }
        record.devices.push(deviceId);
        await env.LICENSES_KV.put(`lic:${key}`, JSON.stringify(record));
      }
      return json({ ok: true, licenseKey: record.key, deviceCount: record.devices.length, maxDevices: record.maxDevices });
    }

    // 6. Self-Service Device Reset
    if (request.method === 'POST' && url.pathname === '/api/licenses/reset') {
      const body = (await request.json().catch(() => ({}))) as { licenseKey?: string; email?: string };
      const key = (body.licenseKey || '').trim().toUpperCase();
      const email = (body.email || '').trim().toLowerCase();
      const raw = await env.LICENSES_KV.get(`lic:${key}`);
      if (!raw) return json({ ok: false, error: 'License not found' }, 404);
      const record = JSON.parse(raw) as LicenseRecord;
      if (record.email.toLowerCase() !== email) return json({ ok: false, error: 'Email mismatch' }, 403);
      record.devices = [];
      await env.LICENSES_KV.put(`lic:${key}`, JSON.stringify(record));
      return json({ ok: true, message: 'All device activations cleared.' });
    }

    return json({ ok: false, error: 'Not found' }, 404);
  }
};
