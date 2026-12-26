import { describe, it, expect } from 'vitest';
import { encryptApiKey, decryptApiKey } from '../security/keyVault';
import { LEGAL_CONFIG } from '../constants/legal';

describe('Part 1: Security Vault & Legal Config', () => {
  it('encrypts and decrypts an API key using AES-GCM without passphrase', async () => {
    const sample = 'AIzaSyTestKey_1234567890_local_only';
    const encrypted = await encryptApiKey(sample);
    expect(encrypted.cipher).not.toContain(sample);
    expect(encrypted.usesPassphrase).toBe(false);
    const decrypted = await decryptApiKey(encrypted);
    expect(decrypted).toBe(sample);
  });

  it('encrypts and decrypts an API key with user passphrase and fails with wrong passphrase', async () => {
    const sample = 'gsk_test_groq_key_987654';
    const encrypted = await encryptApiKey(sample, 'correct-horse-battery');
    expect(encrypted.usesPassphrase).toBe(true);
    const decrypted = await decryptApiKey(encrypted, 'correct-horse-battery');
    expect(decrypted).toBe(sample);
    await expect(decryptApiKey(encrypted, 'wrong-passphrase')).rejects.toThrow();
  });

  it('contains mandatory BYOK legal copy and HSN/SAC 998314', () => {
    expect(LEGAL_CONFIG.coreStatement).toContain('No AI credits');
    expect(LEGAL_CONFIG.coreStatement).toContain('BYOK');
    expect(LEGAL_CONFIG.hsnSacCode).toBe('998314');
    expect(LEGAL_CONFIG.invoiceLineItem).toContain('Excludes AI API Credits');
  });
});
