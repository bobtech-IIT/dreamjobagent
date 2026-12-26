/**
 * Web Crypto API (AES-GCM 256-bit) Key Vault.
 * API keys are encrypted at rest inside browser IndexedDB and NEVER transmitted to OMG Agent servers.
 * - With a user passphrase: uses PBKDF2 (100,000 iterations, SHA-256) for true passphrase-protected encryption.
 * - Without a passphrase: uses an app-derived local obfuscation key so keys are never stored as plaintext
 *   in IndexedDB/localStorage. Enable a passphrase in BYOK Settings for maximum security.
 */

const DEFAULT_DEVICE_SECRET = 'omg-agent-local-device-vault-v1';

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase || DEFAULT_DEVICE_SECRET),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 100000,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export interface EncryptedPayload {
  cipher: string;
  iv: string;
  salt: string;
  usesPassphrase: boolean;
}

export async function encryptApiKey(plainKey: string, passphrase?: string): Promise<EncryptedPayload> {
  if (!plainKey.trim()) {
    throw new Error('Cannot encrypt an empty API key.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const usesPassphrase = Boolean(passphrase && passphrase.trim().length > 0);
  const key = await deriveKey(usesPassphrase ? passphrase!.trim() : DEFAULT_DEVICE_SECRET, salt);

  const enc = new TextEncoder();
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    enc.encode(plainKey.trim())
  );

  return {
    cipher: toBase64(new Uint8Array(cipherBuffer)),
    iv: toBase64(iv),
    salt: toBase64(salt),
    usesPassphrase
  };
}

export async function decryptApiKey(payload: EncryptedPayload, passphrase?: string): Promise<string> {
  const salt = fromBase64(payload.salt);
  const iv = fromBase64(payload.iv);
  const cipher = fromBase64(payload.cipher);
  const key = await deriveKey(
    payload.usesPassphrase ? (passphrase || '').trim() : DEFAULT_DEVICE_SECRET,
    salt
  );

  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    cipher as BufferSource
  );
  return new TextDecoder().decode(plainBuffer);
}
