/**
 * Offline + Online Cryptographic License Key Verifier for OMG Agent.
 * Format: OMG-XXXX-XXXX-CCCC
 *   - First 2 segments (8 chars): Base32 payload (random buyer identifier)
 *   - Last segment (4 chars): Deterministic HMAC-like checksum derived with product salt
 * Prevents random strings like "OMG-1234-5678-9999" from unlocking Pro.
 */

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PRODUCT_SALT = 'OMG_AGENT_V1_LIFETIME_BUILDWITHBABU_2026';

function computeChecksum(payload8: string): string {
  const input = `${PRODUCT_SALT}:${payload8.toUpperCase()}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ch, 0x85ebca6b) >>> 0;
  }
  const c0 = ALPHABET[(h1 >>> 0) % ALPHABET.length];
  const c1 = ALPHABET[(h1 >>> 8) % ALPHABET.length];
  const c2 = ALPHABET[(h2 >>> 0) % ALPHABET.length];
  const c3 = ALPHABET[(h2 >>> 8) % ALPHABET.length];
  return `${c0}${c1}${c2}${c3}`;
}

export function generateSignedLicenseKey(seed?: string): string {
  let payload = '';
  if (seed) {
    const clean = seed.toUpperCase().replace(/[^ABCDEFGHJKLMNPQRSTUVWXYZ23456789]/g, '');
    payload = (clean + 'ABCDEFGH').slice(0, 8);
  } else {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < 8; i++) {
      payload += ALPHABET[bytes[i] % ALPHABET.length];
    }
  }
  const sig = computeChecksum(payload);
  return `OMG-${payload.slice(0, 4)}-${payload.slice(4, 8)}-${sig}`;
}

export function verifySignedLicenseKey(rawKey: string): boolean {
  const clean = rawKey.trim().toUpperCase();
  const match = clean.match(/^OMG-([A-Z2-9]{4})-([A-Z2-9]{4})-([A-Z2-9]{4})$/);
  if (!match) return false;
  const payload = `${match[1]}${match[2]}`;
  const providedSig = match[3];
  return computeChecksum(payload) === providedSig;
}
