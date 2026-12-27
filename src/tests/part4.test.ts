import { describe, it, expect } from 'vitest';
import { LEGAL_CONFIG } from '../constants/legal';
import { MAX_FREE_FETCHES, isValidEmail } from '../security/otpAuth';
import { generateSignedLicenseKey, verifySignedLicenseKey } from '../security/licenseKey';
import { buildTopReferralLeads, updateLeadWithRealName } from '../utils/referralLeadEngine';
import { parseJobUrl } from '../utils/emailPatterns';

describe('v3.0: Production Commercial Readiness, Signed Keys & Smart Lead Engine', () => {
  it('has zero bracketed legal placeholders and real support email / Topmate URLs', () => {
    expect(LEGAL_CONFIG.topmateUrl).toBe('https://topmate.io/buildwithbabu/2484395');
    expect(LEGAL_CONFIG.topmateProfileUrl).toBe('https://topmate.io/buildwithbabu');
    expect(LEGAL_CONFIG.supportEmail).toBe('buildwithbabu@hotmail.com');
    const serialized = JSON.stringify(LEGAL_CONFIG);
    expect(serialized).not.toContain('[Legal Entity Name]');
    expect(serialized).not.toContain('[Support Email]');
    expect(serialized).not.toContain('[Registered Address]');
    expect(serialized).not.toContain('[Grievance Officer Name]');
  });

  it('rejects forged random license keys and accepts cryptographically signed keys', () => {
    expect(verifySignedLicenseKey('OMG-1234-5678-9999')).toBe(false);
    expect(verifySignedLicenseKey('OMG-AAAA-BBBB-CCCC')).toBe(false);
    const validKey = generateSignedLicenseKey('TOPMATE1');
    expect(verifySignedLicenseKey(validKey)).toBe(true);
  });

  it('enforces 2 free fetches and validates emails', () => {
    expect(MAX_FREE_FETCHES).toBe(2);
    expect(isValidEmail('candidate@gmail.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
  });

  it('accurately parses Apple Jobs URL and infers Media/TV department', () => {
    const parsed = parseJobUrl(
      'https://jobs.apple.com/en-us/details/200680912-1936/apple-tv-lead-india?board=17682'
    );
    expect(parsed?.company).toBe('Apple');
    expect(parsed?.reqId).toBe('200680912-1936');
    expect(parsed?.role).toBe('Apple TV Lead India');

    const leads = buildTopReferralLeads({
      company: parsed!.company,
      domain: parsed!.domain,
      role: parsed!.role,
      reqId: parsed!.reqId,
      count: 10
    });
    expect(leads.length).toBe(3);
    expect(leads[0].title).toContain('Media, Content & TV');
    expect(leads[0].name).toBe('');
    expect(leads[0].workEmail).toBe('');

    const updated = updateLeadWithRealName(leads[0], 'Priya Sharma');
    expect(updated.workEmail).toBe('priya.sharma@apple.com');
  });
});
