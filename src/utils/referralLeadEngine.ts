import { buildCorporateEmailPatterns } from './emailPatterns';
import type { LinkedInContact } from '../types';

export interface ReferralLeadCandidate {
  id: string;
  rank: number;
  fitScore: number;
  personaRole:
    | 'Hiring Manager'
    | 'Functional Peer'
    | 'Team Lead / Director'
    | 'Alumni / Warm Connector'
    | 'Talent Partner';
  name: string;
  title: string;
  whyBestFit: string;
  workEmail: string;
  emailPattern: string;
  backupEmails: string[];
  linkedInSearchUrl: string;
  googleExactUrl: string;
  company: string;
  domain: string;
  role: string;
  reqId: string;
  emailStatus: 'Pattern Estimate' | 'Verified';
}

function inferFunctionKeywords(roleTitle: string, jdText: string): string {
  const hay = `${roleTitle} ${jdText}`.toLowerCase();
  if (/market|growth|brand|gtm|demand|content|seo/.test(hay)) return 'Marketing & Growth';
  if (/product|pm|roadmap/.test(hay)) return 'Product Management';
  if (/sales|account|revenue|partner|alliance|bd/.test(hay)) return 'Sales & Partnerships';
  if (/engineer|software|backend|frontend|fullstack|devops|sre|architect/.test(hay)) return 'Engineering';
  if (/data|ai|ml|analytics|science/.test(hay)) return 'Data & AI';
  if (/finance|cfo|fp&a|audit|strategy/.test(hay)) return 'Finance & Strategy';
  if (/hr|people|talent|recruit/.test(hay)) return 'People & Talent';
  if (/ops|operations|supply|chain|program|project/.test(hay)) return 'Operations';
  return 'Core Team';
}

/**
 * Generates the Top 3 or Top 5 best-fit employee referral targets for any role.
 * - Uses role-specific persona ranking (Hiring Manager, Functional Peer, Team Lead, Alumni Connector, Talent Partner).
 * - Computes official corporate email hypotheses + 1-click official LinkedIn & Google lookup links.
 * - Zero unauthorized scraping/botting — strictly human-in-the-loop.
 */
export function buildTopReferralLeads(params: {
  company: string;
  domain: string;
  role: string;
  reqId?: string;
  jdText?: string;
  count?: 3 | 5;
  knownInsiderName?: string;
  knownInsiderTitle?: string;
}): ReferralLeadCandidate[] {
  const company = params.company.trim();
  const domain = (params.domain || `${company.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`).trim();
  const role = params.role.trim();
  const reqId = (params.reqId || '').trim();
  const count = params.count ?? 5;
  const fn = inferFunctionKeywords(role, params.jdText || '');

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
      whyBestFit: `Owns the ${role} headcount directly — strongest decision influence.`,
      searchKeywords: `${company} Head OR VP OR Director ${fn}`,
      sampleName: params.knownInsiderName?.trim() || 'Hiring Manager'
    },
    {
      personaRole: 'Functional Peer',
      title: `Senior ${role.split(/\s+/).slice(0, 3).join(' ')}`,
      fitScore: 92,
      whyBestFit: `Works in the exact same function — fastest & highest referral reply rate.`,
      searchKeywords: `${company} ${role.split(/\s+/).slice(0, 3).join(' ')}`,
      sampleName: 'Peer Referral'
    },
    {
      personaRole: 'Team Lead / Director',
      title: `Director, ${fn}`,
      fitScore: 89,
      whyBestFit: `Oversees neighboring ${fn} pods and refers internally across teams.`,
      searchKeywords: `${company} Director ${fn}`,
      sampleName: 'Team Director'
    },
    {
      personaRole: 'Alumni / Warm Connector',
      title: `${fn} Lead (Shared Network / Alumni)`,
      fitScore: 85,
      whyBestFit: `Shared city, alumni, or mutuals turns a cold ask into a warm intro.`,
      searchKeywords: `${company} ${fn} Lead`,
      sampleName: 'Warm Connector'
    },
    {
      personaRole: 'Talent Partner',
      title: `Senior Talent Acquisition — ${fn}`,
      fitScore: 80,
      whyBestFit: `Screens the requisition directly — best backup once your referral is submitted.`,
      searchKeywords: `${company} Recruiter OR "Talent Acquisition" ${fn}`,
      sampleName: 'Talent Partner'
    }
  ];

  return blueprints.slice(0, count).map((b, idx) => {
    const patterns = buildCorporateEmailPatterns(b.sampleName, domain);
    const linkedInSearchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(b.searchKeywords)}`;
    const googleExactUrl = `https://www.google.com/search?q=${encodeURIComponent(`site:linkedin.com/in "${company}" "${fn}"`)}`;

    return {
      id: `lead-${Date.now()}-${idx}`,
      rank: idx + 1,
      fitScore: b.fitScore,
      personaRole: b.personaRole,
      name: b.sampleName,
      title: b.title,
      whyBestFit: b.whyBestFit,
      workEmail: patterns[0].email,
      emailPattern: patterns[0].pattern,
      backupEmails: patterns.slice(1, 3).map((p) => p.email),
      linkedInSearchUrl,
      googleExactUrl,
      company,
      domain,
      role,
      reqId,
      emailStatus: 'Pattern Estimate'
    };
  });
}

/**
 * Recomputes a lead's official corporate email pattern immediately when the candidate enters a real employee name.
 */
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

/**
 * Converts a ranked referral lead into a standardized 14-column CRM contact ready for Excel export.
 */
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
    status: lead.rank <= 3 ? 'Top Shortlist' : 'Backup',
    role: `${lead.role}${lead.reqId ? ` (${lead.reqId})` : ''}`,
    asked: 'No',
    msgA: `Hi ${first} — noticed your work as ${lead.title} at ${lead.company}. Quick gut-check on the ${lead.role} team before I apply — is there any specific focus area they're prioritizing right now?`,
    msgB: `Thanks ${first}! Role: ${lead.role}${reqPart} | Email: ${candidateEmail} | Happy to share my 1-page CV if you're open to referring me.`,
    email: lead.workEmail,
    jobLink: '',
    profileUrl: lead.linkedInSearchUrl,
    response: lead.whyBestFit
  };
}
