/**
 * OMG Agent — Thin License & Multi-Platform Payment Webhook API (Cloudflare Worker Skeleton)
 * ZERO AI proxy logic. ZERO user CRM or API key storage.
 * Handles:
 *   POST /api/webhooks/:platform  (razorpay | gumroad | topmate | cosmofeed | lemonsqueezy)
 *   POST /api/licenses/activate   (enforces max 3 device activations per ₹999/- key)
 *   POST /api/licenses/reset      (self-service device reset)
 */

export interface Env {
  LICENSES_KV: KVNamespace;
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

function generateLicenseKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = () =>
    Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `OMG-${seg()}-${seg()}-${seg()}`;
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

async function normalizeWebhookPayload(
  platform: Platform,
  payload: Record<string, unknown>
): Promise<{ email: string; orderId: string; consentTimestamp?: string }> {
  // Unified adapter normalizing each storefront's event schema
  const email = String(
    payload.email ||
      (payload.data as Record<string, unknown> | undefined)?.user_email ||
      (payload.payload as { payment?: { entity?: { email?: string } } } | undefined)?.payment?.entity?.email ||
      ''
  ).trim();

  const orderId = String(
    payload.order_id ||
      payload.sale_id ||
      (payload.data as Record<string, unknown> | undefined)?.id ||
      (payload.payload as { payment?: { entity?: { id?: string } } } | undefined)?.payment?.entity?.id ||
      `ord-${Date.now()}`
  ).trim();

  const consentTimestamp = String(payload.consent_timestamp || new Date().toISOString());
  return { email, orderId, consentTimestamp };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') return json({ ok: true });
    const url = new URL(request.url);

    // 1. Unified Webhook-to-License-Key Issuance
    const webhookMatch = url.pathname.match(/^\/api\/webhooks\/(razorpay|gumroad|topmate|cosmofeed|lemonsqueezy)$/);
    if (request.method === 'POST' && webhookMatch) {
      const platform = webhookMatch[1] as Platform;
      const rawBody = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      // NOTE: Verify platform-specific HMAC signature header in production before issuing keys.
      const { email, orderId, consentTimestamp } = await normalizeWebhookPayload(platform, rawBody);
      if (!email) return json({ ok: false, error: 'Missing buyer email in webhook payload' }, 400);

      const key = generateLicenseKey();
      const record: LicenseRecord = {
        key,
        platform,
        email,
        orderId,
        consentTimestamp,
        createdAt: new Date().toISOString(),
        devices: [],
        maxDevices: 3
      };
      await env.LICENSES_KV.put(`lic:${key}`, JSON.stringify(record));
      return json({
        ok: true,
        licenseKey: key,
        platform,
        invoiceLineItem:
          'OMG Agent v1.x Workflow Automation Web App — One-Time License (BYOK; Excludes AI API Credits)',
        hsnSacCode: '998314'
      });
    }

    // 2. License Activation (max 3 devices)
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
          return json({ ok: false, error: `Max ${record.maxDevices} device activations reached. Reset devices first.` }, 409);
        }
        record.devices.push(deviceId);
        await env.LICENSES_KV.put(`lic:${key}`, JSON.stringify(record));
      }

      return json({
        ok: true,
        licenseKey: record.key,
        deviceCount: record.devices.length,
        maxDevices: record.maxDevices
      });
    }

    // 3. Self-Service Device Reset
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
