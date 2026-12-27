/**
 * Owner CLI: Generate valid signed OMG Agent Lifetime License Keys for Topmate / Razorpay buyers.
 * Usage: node scripts/mint-license.mjs [count]
 */
import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PRODUCT_SALT = 'OMG_AGENT_V1_LIFETIME_BUILDWITHBABU_2026';

function computeChecksum(payload8) {
  const input = `${PRODUCT_SALT}:${payload8.toUpperCase()}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ch, 0x85ebca6b) >>> 0;
  }
  return (
    ALPHABET[(h1 >>> 0) % ALPHABET.length] +
    ALPHABET[(h1 >>> 8) % ALPHABET.length] +
    ALPHABET[(h2 >>> 0) % ALPHABET.length] +
    ALPHABET[(h2 >>> 8) % ALPHABET.length]
  );
}

const count = Math.max(1, Number(process.argv[2] || 5));
console.log(`Generating ${count} valid OMG Agent Lifetime Pro License Key(s):\n`);
for (let i = 0; i < count; i++) {
  const bytes = crypto.randomBytes(8);
  let payload = '';
  for (let j = 0; j < 8; j++) payload += ALPHABET[bytes[j] % ALPHABET.length];
  const sig = computeChecksum(payload);
  console.log(`  ${i + 1}. OMG-${payload.slice(0, 4)}-${payload.slice(4, 8)}-${sig}`);
}
