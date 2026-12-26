import { describe, it, expect } from 'vitest';
import { LEGAL_CONFIG } from '../constants/legal';
import { MAX_FREE_FETCHES, isValidEmail } from '../security/otpAuth';
import { buildTopReferralLeads, updateLeadWithRealName } from '../utils/referralLeadEngine';
import { parseJobUrl } from '../utils/emailPatterns';

describe('v2.0: OTP Quota, Strict Max-3 Top Leads & Topmate Checkout', () => {
  it('accurately parses Apple Jobs URL including Job ID and Role Title', () => {
    const parsed = parseJobUrl('https://jobs.apple.com/en-us/details/200680912-1936/apple-tv-lead-india?board=17682');
    expect(parsed?.company).toBe('Apple');
    expect(parsed?.domain).toBe('apple.com');
    expect(parsed?.reqId).toBe('200680912-1936');
    expect(parsed?.role).toBe('Apple TV Lead India');
  });
  it('wires exact Topmate checkout URL and sets free-tier limit strictly to 2 fetches', () => {
    expect(LEGAL_CONFIG.topmateUrl).toBe('https://topmate.io/buildwithbabu/2484395');
    expect(MAX_FREE_FETCHES).toBe(2);
    expect(isValidEmail('candidate@gmail.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
  });

  it('strictly caps referral leads at MAX 3 even if higher count is requested', () => {
    const leads = buildTopReferralLeads({
      company: 'Microsoft',
      domain: 'microsoft.com',
      role: 'Senior Director, Cloud & AI GTM',
      count: 10
    });
    expect(leads.length).toBe(3);
    expect(leads.map((l) => l.personaRole)).toEqual([
      'Hiring Manager',
      'Functional Peer',
      'Director / Lead'
    ]);
  });

  it('recomputes official corporate email pattern when real employee name is entered', () => {
    const [lead] = buildTopReferralLeads({
      company: 'Apple',
      domain: 'apple.com',
      role: 'Enterprise Marketing Manager'
    });
    const updated = updateLeadWithRealName(lead, 'Monika Tiwari');
    expect(updated.workEmail).toBe('monika.tiwari@apple.com');
    expect(updated.linkedInSearchUrl).toContain('Monika%20Tiwari');
  });
});
