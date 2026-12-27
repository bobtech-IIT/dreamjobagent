import { buildCorporateEmailPatterns } from './emailPatterns';
import type { LinkedInContact } from '../types';

export interface ReferralLeadCandidate {
  id: string;
  rank: number;
  fitScore: number;
  personaRole: 'Hiring Manager' | 'Functional Peer' | 'Director / Lead';
  name: string;
  title: string;
  whyBestFit: string;
  workEmail: string;
  emailPattern: string;
  backupEmails: string[];
  linkedInSearchUrl: string;
  linkedInProfileUrl: string;
  googleExactUrl: string;
  company: string;
  domain: string;
  role: string;
  reqId: string;
  emailStatus: 'MX Verified' | 'Domain MX Active' | 'Unverified' | 'Checking...' | 'Verified';
  mxInfo?: string;
}

const DISPOSABLE = new Set([
  'mailinator.com',
  'guerrillamail.com',
  '10minutemail.com',
  'temp-mail.org',
  'yopmail.com'
]);

function inferFunction(roleTitle: string, jdText: string): string {
  const hay = `${roleTitle} ${jdText}`.toLowerCase();
  if (/\btv\b|streaming|media|entertainment|content|studio|music|video/.test(hay)) return 'Media, Content & TV';
  if (/market|growth|brand|gtm|demand|seo|comms|pr\b/.test(hay)) return 'Marketing & Growth';
  if (/product|pm\b|roadmap/.test(hay)) return 'Product Management';
  if (/sales|account|revenue|partner|alliance|bd\b|commercial/.test(hay)) return 'Sales & Partnerships';
  if (/cloud|azure|aws|gcp|solutions|architect/.test(hay)) return 'Cloud & Enterprise';
  if (/engineer|software|backend|frontend|fullstack|devops|sre|developer/.test(hay)) return 'Engineering';
  if (/data|\bai\b|\bml\b|analytics|science/.test(hay)) return 'Data & AI';
  if (/design|ux\b|ui\b|creative/.test(hay)) return 'Design & UX';
  if (/retail|store|category|merchandising|ecommerce/.test(hay)) return 'Retail & Consumer';
  if (/finance|cfo|fp&a|audit|strategy|consulting/.test(hay)) return 'Finance & Strategy';
  if (/\bhr\b|people|talent|recruit/.test(hay)) return 'People & Talent';
  if (/ops|operations|supply|chain|program|project/.test(hay)) return 'Operations';
  return 'Business Leadership';
}

/**
 * Real DNS-over-HTTPS MX record verification for the lead's corporate domain.
 * Checks syntax + disposable list + active mail server (MX) records.
 */
export async function verifyEmailDomainMx(email: string): Promise<{
  status: 'MX Verified' | 'Unverified';
  mxInfo: string;
}> {
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return { status: 'Unverified', mxInfo: 'Invalid email format' };
  }
  const domain = clean.split('@')[1];
  if (DISPOSABLE.has(domain)) {
    return { status: 'Unverified', mxInfo: 'Disposable domain blocked' };
  }
  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`,
      { headers: { Accept: 'application/dns-json' } }
    );
    if (!res.ok) return { status: 'Unverified', mxInfo: 'DNS check unavailable' };
    const data = (await res.json()) as { Answer?: Array<{ data?: string }> };
    const answers = (data.Answer || []).map((a) => String(a.data || '')).filter(Boolean);
    if (answers.length > 0) {
      return { status: 'MX Verified', mxInfo: `Mail server active (${answers.length} MX)` };
    }
    return { status: 'Unverified', mxInfo: 'No MX record found' };
  } catch {
    return { status: 'Unverified', mxInfo: 'Network offline — check later' };
  }
}

/**
 * Strictly returns MAX 3 best-fit referral leads per job (1–3 employees).
 * Why max 3? Submitting 4+ referrals for the exact same role sends a negative signal to hiring teams.
 */
export function buildTopReferralLeads(params: {
  company: string;
  domain: string;
  role: string;
  reqId?: string;
  jdText?: string;
  count?: number;
  knownInsiderName?: string;
  knownInsiderTitle?: string;
}): ReferralLeadCandidate[] {
  const company = params.company.trim();
  const domain = (params.domain || `${company.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`).trim();
  const role = params.role.trim();
  const reqId = (params.reqId || '').trim();
  const cappedCount = Math.min(Math.max(params.count ?? 3, 1), 3); // STRICT MAX 3
  const fn = inferFunction(role, params.jdText || '');

  const cleanRoleNoCompany = role
    .replace(new RegExp(`\\b${company.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'ig'), '')
    .replace(/\s+/g, ' ')
    .trim();
  const shortRole = (cleanRoleNoCompany || role).split(/\s+/).slice(0, 3).join(' ');

  const blueprints: Array<{
    personaRole: ReferralLeadCandidate['personaRole'];
    title: string;
    fitScore: number;
    whyBestFit: string;
    searchKeywords: string;
    sampleName: string;
  }> = [
    {
      personaRole: 'Hiring Manager',
      title: params.knownInsiderTitle?.trim() || `Head / VP of ${fn}`,
      fitScore: 96,
      whyBestFit: `Owns the ${role} headcount — strongest direct decision influence.`,
      searchKeywords: `${company} Head OR VP ${fn}`,
      sampleName: params.knownInsiderName?.trim() || ''
    },
    {
      personaRole: 'Functional Peer',
      title: `Senior ${shortRole}`,
      fitScore: 92,
      whyBestFit: `Same team & domain — fastest referral submission and reply rate.`,
      searchKeywords: `${company} ${shortRole}`,
      sampleName: ''
    },
    {
      personaRole: 'Director / Lead',
      title: `Director, ${fn}`,
      fitScore: 89,
      whyBestFit: `Adjacent ${fn} leader who can vouch internally without overlap.`,
      searchKeywords: `${company} Director ${fn}`,
      sampleName: ''
    }
  ];

  return blueprints.slice(0, cappedCount).map((b, idx) => {
    const hasRealName = Boolean(params.knownInsiderName && idx === 0);
    const patterns = hasRealName ? buildCorporateEmailPatterns(params.knownInsiderName!, domain) : [];
    const linkedInSearchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(b.searchKeywords)}`;
    const googleExactUrl = `https://www.google.com/search?q=${encodeURIComponent(`site:linkedin.com/in "${company}" "${fn}"`)}`;

    return {
      id: `lead-${Date.now()}-${idx}`,
      rank: idx + 1,
      fitScore: b.fitScore,
      personaRole: b.personaRole,
      name: hasRealName ? params.knownInsiderName!.trim() : '',
      title: b.title,
      whyBestFit: b.whyBestFit,
      workEmail: hasRealName ? patterns[0].email : '',
      emailPattern: hasRealName ? patterns[0].pattern : 'first.last',
      backupEmails: hasRealName ? patterns.slice(1, 3).map((p) => p.email) : [],
      linkedInSearchUrl,
      linkedInProfileUrl: '',
      googleExactUrl,
      company,
      domain,
      role,
      reqId,
      emailStatus: 'Checking...'
    };
  });
}

export function updateLeadWithRealName(
  lead: ReferralLeadCandidate,
  realName: string
): ReferralLeadCandidate {
  const cleanName = realName.trim();
  const patterns = buildCorporateEmailPatterns(cleanName || lead.personaRole, lead.domain);
  const linkedInSearchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${cleanName} ${lead.company}`.trim())}`;
  const googleExactUrl = `https://www.google.com/search?q=${encodeURIComponent(`site:linkedin.com/in "${cleanName}" "${lead.company}"`)}`;
  return {
    ...lead,
    name: cleanName || lead.personaRole,
    workEmail: patterns[0].email,
    emailPattern: patterns[0].pattern,
    backupEmails: patterns.slice(1, 3).map((p) => p.email),
    linkedInSearchUrl,
    googleExactUrl
  };
}

export function leadToCrmContact(
  lead: ReferralLeadCandidate,
  candidateEmail: string
): LinkedInContact {
  const first = lead.name.split(/\s+/)[0] || 'there';
  const reqPart = lead.reqId ? ` (Job ID: ${lead.reqId})` : '';
  return {
    id: `crm-${Date.now()}-${lead.rank}`,
    company: lead.company,
    name: lead.name,
    title: `${lead.title} · ${lead.fitScore}% Fit (${lead.personaRole})`,
    location: 'Company HQ / Remote',
    mutuals: 0,
    status: 'Top Shortlist',
    role: `${lead.role}${lead.reqId ? ` (${lead.reqId})` : ''}`,
    asked: 'No',
    msgA: `Hi ${first} — noticed your work as ${lead.title} at ${lead.company}. Quick gut-check on the ${lead.role} team before I apply — what's the top priority for this role?`,
    msgB: `Thanks ${first}! Role: ${lead.role}${reqPart} | Email: ${candidateEmail} | Happy to share my 1-page CV if you're open to referring me.`,
    email: lead.workEmail,
    jobLink: '',
    profileUrl: lead.linkedInProfileUrl.trim() || lead.linkedInSearchUrl,
    response: `${lead.emailStatus} · ${lead.whyBestFit}`
  };
}
