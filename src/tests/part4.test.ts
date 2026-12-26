import { describe, it, expect } from 'vitest';
import { LEGAL_CONFIG } from '../constants/legal';
import { DEFAULT_BYOK_CONFIG } from '../db/database';
import { PROVIDER_CATALOG, getActiveModelDisplayLabel } from '../ai/catalog';

describe('Part 4: Topmate Checkout Integration & Cross-Provider Key Safety', () => {
  it('wires the exact Topmate purchase URL in LEGAL_CONFIG', () => {
    expect(LEGAL_CONFIG.topmateUrl).toBe('https://topmate.io/buildwithbabu/2484395');
    expect(LEGAL_CONFIG.priceLabel).toBe('₹999/-');
    expect(LEGAL_CONFIG.tagline).toContain('Jobs. Referrals. Faster.');
  });

  it('shows Demo status when a paid/free provider has no key saved after switching', () => {
    const groqWithoutKey = {
      ...DEFAULT_BYOK_CONFIG,
      provider: 'groq' as const,
      modelId: PROVIDER_CATALOG.groq.defaultModelId,
      hasKey: false
    };
    expect(getActiveModelDisplayLabel(groqWithoutKey).label).toBe('Mode: Demo (Add Free Key)');
    expect(getActiveModelDisplayLabel(groqWithoutKey).tone).toBe('demo');
  });
});
