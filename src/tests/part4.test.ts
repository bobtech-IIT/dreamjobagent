import { describe, it, expect } from 'vitest';
import { LEGAL_CONFIG } from '../constants/legal';
import { DEFAULT_BYOK_CONFIG } from '../db/database';
import { PROVIDER_CATALOG, getActiveModelDisplayLabel } from '../ai/catalog';
import { buildTopReferralLeads, updateLeadWithRealName } from '../utils/referralLeadEngine';

describe('Part 4: Topmate Checkout Integration & Top 3-5 Referral Lead Engine', () => {
  it('wires the exact Topmate purchase URL in LEGAL_CONFIG', () => {
    expect(LEGAL_CONFIG.topmateUrl).toBe('https://topmate.io/buildwithbabu/2484395');
    expect(LEGAL_CONFIG.priceLabel).toBe('₹999/-');
    expect(LEGAL_CONFIG.tagline).toContain('Jobs. Referrals. Faster.');
  });

  it('shows Demo status when a provider has no key saved after switching', () => {
    const groqWithoutKey = {
      ...DEFAULT_BYOK_CONFIG,
      provider: 'groq' as const,
      modelId: PROVIDER_CATALOG.groq.defaultModelId,
      hasKey: false
    };
    expect(getActiveModelDisplayLabel(groqWithoutKey).label).toBe('Mode: Demo (Add Free Key)');
    expect(getActiveModelDisplayLabel(groqWithoutKey).tone).toBe('demo');
  });

  it('ranks Top 3 or Top 5 referral leads and recomputes official email on real name entry', () => {
    const leads3 = buildTopReferralLeads({
      company: 'Stripe',
      domain: 'stripe.com',
      role: 'Growth Marketing Manager',
      count: 3
    });
    expect(leads3.length).toBe(3);
    expect(leads3[0].rank).toBe(1);
    expect(leads3[0].personaRole).toBe('Hiring Manager');

    const updated = updateLeadWithRealName(leads3[0], 'Priya Nair');
    expect(updated.workEmail).toBe('priya.nair@stripe.com');
    expect(updated.linkedInSearchUrl).toContain('Priya%20Nair');
  });
});
