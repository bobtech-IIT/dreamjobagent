import { describe, it, expect } from 'vitest';
import { hashPassword, DEMO_EMAIL, DEMO_PASSWORD } from '../security/localAuth';

describe('Part 4: Local Auth & Brand Assets', () => {
  it('hashes passwords deterministically with salt via Web Crypto SHA-256', async () => {
    const h1 = await hashPassword('secret123', 'salt-a');
    const h2 = await hashPassword('secret123', 'salt-a');
    const h3 = await hashPassword('secret123', 'salt-b');
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1.length).toBe(64);
  });

  it('defines synthetic non-personal demo credentials', () => {
    expect(DEMO_EMAIL).toBe('demo@omgagent.app');
    expect(DEMO_PASSWORD.length).toBeGreaterThanOrEqual(8);
  });
});
