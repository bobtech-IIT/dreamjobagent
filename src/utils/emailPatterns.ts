import type { CandidateProfile, SentRecord } from '../types';

export interface EmailPatternCandidate {
  pattern: 'first.last' | 'finitial+last' | 'first_last' | 'first' | 'firstlast';
  email: string;
}

/**
 * Generates up to 5 prioritized corporate email hypotheses:
 * first.last, finitial+last, first_last, first, firstlast.
 */
export function buildCorporateEmailPatterns(
  fullName: string,
  domain: string
): EmailPatternCandidate[] {
  const cleanDomain = (domain || 'company.com')
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .trim();

  const parts = (fullName || 'Hiring Manager')
    .replace(/,.*$/, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z\s-]/g, '')
    .split(/\s+/)
    .filter(Boolean);

  const first = parts[0] || 'hiring';
  const last = parts.length > 1 ? parts[parts.length - 1] : 'manager';
  const f = first[0] || 'h';

  return [
    { pattern: 'first.last', email: `${first}.${last}@${cleanDomain}` },
    { pattern: 'finitial+last', email: `${f}${last}@${cleanDomain}` },
    { pattern: 'first_last', email: `${first}_${last}@${cleanDomain}` },
    { pattern: 'first', email: `${first}@${cleanDomain}` },
    { pattern: 'firstlast', email: `${first}${last}@${cleanDomain}` }
  ];
}

/**
 * Strict 3-Attempt Bounce Retry Waterfall.
 * - Attempts 1 -> 2 -> 3 promote the next distinct corporate email pattern.
 * - Bounce on Attempt #3 permanently drops email and sets LinkedIn-Only Fallback.
 */
export function applyBounceRetry(record: SentRecord): SentRecord {
  if (record.status === 'dropped') return record;

  const bouncedEmails = record.bouncedEmails.includes(record.activeEmail)
    ? [...record.bouncedEmails]
    : [...record.bouncedEmails, record.activeEmail];

  if (record.attempts >= 3) {
    return {
      ...record,
      bouncedEmails,
      status: 'dropped',
      statusNote: 'Dropped after 3 bounces · LinkedIn-Only'
    };
  }

  const candidates = buildCorporateEmailPatterns(record.insider, record.domain);
  const used = new Set([
    record.activeEmail.toLowerCase(),
    ...bouncedEmails.map((e) => e.toLowerCase())
  ]);
  const next = candidates.find((c) => !used.has(c.email.toLowerCase()));

  if (!next) {
    return {
      ...record,
      bouncedEmails,
      status: 'dropped',
      statusNote: 'Dropped (No patterns left) · LinkedIn-Only'
    };
  }

  const nextAttempt = record.attempts + 1;
  return {
    ...record,
    bouncedEmails,
    activeEmail: next.email,
    pattern: next.pattern,
    attempts: nextAttempt,
    status: 'retried',
    statusNote: `Retried (#${nextAttempt}) · Ready`
  };
}

export function buildPlainTextEmail(rec: SentRecord, profile: CandidateProfile): string {
  const firstName = (rec.insider || 'there').split(/\s+/)[0];
  const reqPart = rec.reqId ? ` (${rec.reqId})` : '';
  const opener =
    rec.mode === 'not_applied'
      ? `I noticed the ${rec.role}${reqPart} opening at ${rec.company} and wanted to reach out before applying formally to ask if you might be open to sharing a brief referral or pointing me toward the hiring team.`
      : `I recently applied for the ${rec.role}${reqPart} role at ${rec.company} and wanted to introduce myself briefly in case you can flag my profile with the hiring team.`;

  return [
    `Subject: ${rec.role}${reqPart} — ${profile.name}`,
    '',
    `Hi ${firstName},`,
    '',
    opener,
    '',
    `Quick snapshot: ${profile.pitch}`,
    '',
    `Attached: ${rec.cvFile}`,
    '',
    profile.signOff || 'Warm regards,',
    profile.name,
    `${profile.phone} | ${profile.email}`
  ].join('\n');
}

/**
 * Generates a concise referral note hard-capped at <= 50 words and <= 300 characters.
 */
export function buildLinkedInNote(rec: SentRecord, profile: CandidateProfile): string {
  const firstName = (rec.insider || 'there').split(/\s+/)[0];
  const jobId = (rec.reqId || 'Open Role').trim();
  const verb = rec.mode === 'not_applied' ? 'interested in' : 'applied for';

  let note = `Hi ${firstName}, I'm ${verb} ${rec.role} at ${rec.company} (Job ID: ${jobId}). Would you be open to a quick referral? My email is ${profile.email} — happy to share my CV. Thanks, ${profile.name}`;

  // Enforce <= 50 words
  const words = note.trim().split(/\s+/);
  if (words.length > 50) {
    note = words.slice(0, 50).join(' ');
  }

  // Enforce <= 300 characters
  if (note.length > 300) {
    note = `${note.slice(0, 297).trimEnd()}...`;
  }
  return note;
}

export function resolveLinkedInUrls(insider: string, company: string, existingUrl?: string) {
  const clean = (existingUrl || '').trim();
  const isDirect = /^https?:\/\/(www\.)?linkedin\.com\/in\//i.test(clean);
  const kw = [insider, company].filter(Boolean).join(' ').trim();
  const searchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(kw)}`;
  const googleExactUrl = `https://www.google.com/search?q=${encodeURIComponent(`site:linkedin.com/in "${insider}" "${company}"`)}`;
  return {
    isDirect,
    primaryUrl: isDirect ? clean : searchUrl,
    searchUrl,
    googleExactUrl
  };
}

export function buildGmailComposeUrl(rec: SentRecord, profile: CandidateProfile): string {
  const raw = rec.emailBody || buildPlainTextEmail(rec, profile);
  const lines = raw.split(/\r?\n/);
  let subject = `${rec.role} at ${rec.company}`;
  let body = raw;
  if (lines[0] && /^subject:/i.test(lines[0])) {
    subject = lines[0].replace(/^subject:\s*/i, '').trim();
    body = lines.slice(1).join('\n').trimStart();
  }
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(rec.activeEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function parseJobUrl(rawUrl: string): {
  company: string;
  domain: string;
  reqId: string;
  role: string;
} | null {
  try {
    const u = new URL(rawUrl.trim());
    const pathSegs = u.pathname.split('/').filter(Boolean);
    let company = u.hostname.replace(/^(www|careers|jobs|apply)\./, '').split('.')[0];
    let domain = `${company}.com`;
    let reqId = '';
    let role = '';

    const toTitleCase = (slug: string) =>
      slug
        .replace(/[-_]+/g, ' ')
        .trim()
        .split(/\s+/)
        .map((w) => {
          if (/^(ai|ml|gtm|tv|vp|svp|evp|cfo|cto|ceo|hr|apac|emea|us|uk|in|api|b2b|b2c)$/i.test(w)) {
            return w.toUpperCase();
          }
          return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
        })
        .join(' ');

    if (
      u.hostname.includes('greenhouse.io') ||
      u.hostname.includes('lever.co') ||
      u.hostname.includes('ashbyhq.com')
    ) {
      if (pathSegs[0]) {
        company = pathSegs[0].replace(/[-_]/g, ' ');
        domain = `${pathSegs[0].toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;
      }
      reqId = pathSegs.find((s) => /^\d{5,}$/.test(s) || /^[0-9a-f-]{8,}$/i.test(s)) || '';
    } else if (u.hostname.includes('jobs.apple.com')) {
      // Example: /en-us/details/200680912-1936/apple-tv-lead-india
      company = 'Apple';
      domain = 'apple.com';
      const detailsIdx = pathSegs.findIndex((s) => s.toLowerCase() === 'details');
      if (detailsIdx !== -1) {
        reqId = pathSegs[detailsIdx + 1] || '';
        const roleSlug = pathSegs[detailsIdx + 2] || '';
        if (roleSlug) role = toTitleCase(roleSlug);
      }
    } else if (u.hostname.includes('linkedin.com')) {
      // Example: /jobs/view/director-product-at-microsoft-1234567890
      const viewSeg = pathSegs.find((s) => s.toLowerCase() === 'view');
      const idx = viewSeg ? pathSegs.indexOf('view') : -1;
      const slug = idx !== -1 ? pathSegs[idx + 1] || '' : '';
      const idMatch = slug.match(/(\d{6,})$/);
      if (idMatch) reqId = idMatch[1];
      const cleaned = slug.replace(/-?\d{6,}$/, '');
      const atSplit = cleaned.split('-at-');
      if (atSplit.length >= 2) {
        role = toTitleCase(atSplit[0]);
        company = toTitleCase(atSplit[atSplit.length - 1]);
        domain = `${atSplit[atSplit.length - 1].toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;
      } else if (cleaned && !/^\d+$/.test(cleaned)) {
        role = toTitleCase(cleaned);
      }
    } else {
      domain = u.hostname.replace(/^(www|careers|jobs|apply)\./, '');
      company = domain.split('.')[0];
      const idIdx = pathSegs.findIndex((s) => /\d{4,}/.test(s));
      if (idIdx !== -1) {
        const seg = pathSegs[idIdx];
        // Pure numeric or numeric-numeric ID like "200680912-1936"
        if (/^\d+(-\d+)?$/.test(seg)) {
          reqId = seg;
          const nextSeg = pathSegs[idIdx + 1] || '';
          if (nextSeg && !/^\d+$/.test(nextSeg)) {
            role = toTitleCase(nextSeg);
          }
        } else {
          const m = seg.match(/^(\d{4,})-([a-zA-Z].+)$/);
          if (m) {
            reqId = m[1];
            role = toTitleCase(m[2]);
          } else {
            reqId = seg;
          }
        }
      }
    }

    company = toTitleCase(company);
    return { company, domain, reqId, role };
  } catch {
    return null;
  }
}
