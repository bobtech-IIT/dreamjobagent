import type { LinkedInContact, SentRecord, CandidateProfile } from '../types';
import { buildCorporateEmailPatterns, buildPlainTextEmail, buildLinkedInNote } from '../utils/emailPatterns';

/**
 * Curated directory covering major Global MNCs in India + Nifty 500 employers.
 * Users can also select "Others (Manual Typing)" for any startup or global employer.
 */
export const INDIA_MNCS = [
  'Google', 'Microsoft', 'Apple', 'Amazon', 'Meta', 'NVIDIA', 'Adobe', 'Salesforce',
  'Oracle', 'SAP', 'Accenture', 'Capgemini', 'Deloitte', 'EY', 'PwC', 'KPMG', 'IBM',
  'Cisco', 'Intel', 'Qualcomm', 'AMD', 'ServiceNow', 'Snowflake', 'Databricks',
  'Atlassian', 'Stripe', 'PayPal', 'Uber', 'Airbnb', 'Netflix', 'LinkedIn', 'Shopify',
  'Cloudflare', 'CrowdStrike', 'Palo Alto Networks', 'Bosch', 'Siemens', 'Philips',
  'Honeywell', 'Schneider Electric', 'ABB', 'Unilever / HUL', 'Procter & Gamble',
  'Nestle India', 'PepsiCo', 'Coca-Cola', 'Novartis', 'Pfizer', 'AstraZeneca',
  'JPMorgan Chase', 'Goldman Sachs', 'Morgan Stanley', 'Citibank', 'Barclays', 'HSBC',
  'Mastercard', 'Visa', 'McKinsey & Company', 'Boston Consulting Group', 'Walmart Global Tech'
];

export const NIFTY_500_COMPANIES = [
  'Reliance Industries', 'TCS (Tata Consultancy Services)', 'HDFC Bank', 'ICICI Bank',
  'Bharti Airtel', 'State Bank of India (SBI)', 'Infosys', 'Hindustan Unilever (HUL)',
  'ITC', 'Larsen & Toubro (L&T)', 'Bajaj Finance', 'Axis Bank', 'Kotak Mahindra Bank',
  'Mahindra & Mahindra', 'Sun Pharmaceutical', 'Maruti Suzuki India', 'HCL Technologies',
  'NTPC', 'UltraTech Cement', 'Titan Company', 'Tata Motors', 'Bajaj Finserv',
  'Adani Enterprises', 'Wipro', 'JSW Steel', 'Tata Steel', 'Asian Paints',
  'Zomato (Eternal)', 'Trent', 'Avenue Supermarts (DMart)', 'Tech Mahindra', 'LTIMindtree',
  'Dr. Reddy\'s Laboratories', 'Cipla', 'Apollo Hospitals', 'Pidilite Industries',
  'Britannia Industries', 'Havells India', 'Persistent Systems', 'Coforge', 'Mphasis',
  'KPIT Technologies', 'Tata Elxsi', 'Swiggy', 'Delhivery', 'IndiGo (InterGlobe Aviation)',
  'DLF', 'Info Edge (Naukri)', 'PB Fintech (Policybazaar)', 'FSN E-Commerce (Nykaa)'
];

export const PUBLIC_REPO_SOURCE_URL =
  'https://api.github.com/repos/poteto/hiring-without-whiteboards';
export const PUBLIC_REPO_COMPANIES_RAW =
  'https://raw.githubusercontent.com/remoteintech/remote-jobs/main/package.json';

/**
 * Privacy-safe synthetic sample contacts inspired by public open-source tech employer directories.
 * Zero personal/private user data is embedded.
 */
export function buildInitialContacts(): LinkedInContact[] {
  return [
    {
      id: 'demo-c1',
      company: 'GitLab',
      name: 'Maya Lin',
      title: 'VP, Ecosystem & Strategic Alliances',
      location: 'Remote (APAC / Global)',
      mutuals: 42,
      status: 'Top Shortlist',
      role: 'Sr. Partner Solutions Manager (GH-886331)',
      asked: 'Yes',
      msgA: "Hi Maya — noticed we share 42 mutuals in enterprise ecosystems. Quick gut-check on GitLab's APAC partner motion: are co-sell deals closing faster on DevSecOps consolidation or AI workflow automation right now?",
      msgB: 'Thanks for the perspective, Maya! Sharing details for the GitLab role: Sr. Partner Solutions Manager (Job ID: GH-886331) | Email: alex.morgan@example.com | Happy to send my 1-page CV right over.',
      email: 'alex.morgan@example.com',
      jobLink: 'https://about.gitlab.com/jobs/',
      profileUrl: '',
      response: 'Positive reply — asked for CV PDF'
    },
    {
      id: 'demo-c2',
      company: 'Supabase',
      name: 'Daniel Park',
      title: 'Head of Developer Growth',
      location: 'Singapore (Remote)',
      mutuals: 28,
      status: 'Top Shortlist',
      role: 'Head of AI Native Operations (Ashby-9C04)',
      asked: 'No',
      msgA: "Hi Daniel — saw we share 28 mutuals across dev-tools GTM. Curious from inside Supabase: is enterprise adoption accelerating faster through Postgres vector workloads or managed auth/edge workflows?",
      msgB: 'Appreciate it, Daniel! Role: Head of AI Native Operations (Job ID: Ashby-9C04) | Email: alex.morgan@example.com | Link: https://supabase.com/careers',
      email: 'alex.morgan@example.com',
      jobLink: 'https://supabase.com/careers',
      profileUrl: '',
      response: ''
    },
    {
      id: 'demo-c3',
      company: 'Stripe',
      name: 'Priya Nair',
      title: 'Director, Enterprise Marketing APAC',
      location: 'Bengaluru, India',
      mutuals: 64,
      status: 'Top Shortlist',
      role: 'Head of Growth Marketing APAC (REQ-90412)',
      asked: 'Yes',
      msgA: "Hi Priya — fellow APAC GTM leader with 64 mutuals! Quick check on Stripe India/SEA: are enterprise fintech buyers prioritizing billing automation or cross-border payment conversion right now?",
      msgB: 'Super helpful, Priya! Portal details: Head of Growth Marketing APAC (Job ID: REQ-90412) | Email: alex.morgan@example.com | Link: https://stripe.com/jobs',
      email: 'alex.morgan@example.com',
      jobLink: 'https://stripe.com/jobs',
      profileUrl: '',
      response: 'OOO until next Monday'
    },
    {
      id: 'demo-c4',
      company: 'Databricks',
      name: 'Rohan Kulkarni',
      title: 'RVP Marketing, APJ',
      location: 'Mumbai, India',
      mutuals: 31,
      status: 'Backup',
      role: 'Director, AI Partner Marketing (GH-749201)',
      asked: 'No',
      msgA: "Hi Rohan — noticed we share 31 mutuals across cloud & AI data teams. Quick question: are APJ enterprise workshops landing stronger on Lakehouse cost ROI or agentic AI production pipelines?",
      msgB: 'Thanks Rohan! Role: Director, AI Partner Marketing (Job ID: GH-749201) | Email: alex.morgan@example.com | Link: https://www.databricks.com/company/careers',
      email: 'alex.morgan@example.com',
      jobLink: 'https://www.databricks.com/company/careers',
      profileUrl: '',
      response: ''
    },
    {
      id: 'demo-c5',
      company: 'Cloudflare',
      name: 'Elena Rostova',
      title: 'Director, Global Solutions GTM',
      location: 'Remote (EMEA / APAC)',
      mutuals: 19,
      status: 'Pool',
      role: 'Enterprise GTM Lead (GH-551802)',
      asked: 'No',
      msgA: "Hi Elena — saw your work scaling Cloudflare's solutions GTM team. Quick check: in mid-market security renewals, is Zero Trust bundling or AI Gateway adoption leading expansion deals?",
      msgB: 'Thanks Elena! Role: Enterprise GTM Lead (Job ID: GH-551802) | Email: alex.morgan@example.com | Link: https://www.cloudflare.com/careers/',
      email: 'alex.morgan@example.com',
      jobLink: 'https://www.cloudflare.com/careers/',
      profileUrl: '',
      response: ''
    },
    {
      id: 'demo-c6',
      company: 'Infosys',
      name: 'Vikram Deshmukh',
      title: 'Principal Consultant, AI & Cloud Advisory',
      location: 'Pune, India',
      mutuals: 53,
      status: 'Top Shortlist',
      role: 'Principal Consultant – GenAI (INFSYS-254553)',
      asked: 'No',
      msgA: "Hi Vikram — fellow Pune leader with 53 mutuals! Curious from inside Infosys Consulting: are enterprise AI rollouts hitting bigger friction in data governance or workflow adoption?",
      msgB: 'Appreciate it, Vikram! Role: Principal Consultant – GenAI (Job ID: INFSYS-254553) | Email: alex.morgan@example.com',
      email: 'alex.morgan@example.com',
      jobLink: 'https://www.infosys.com/careers/',
      profileUrl: '',
      response: ''
    }
  ];
}

export function buildInitialSentRecords(profile: CandidateProfile): SentRecord[] {
  const seeds: Array<{
    id: string;
    company: string;
    domain: string;
    role: string;
    reqId: string;
    insider: string;
    insiderTitle: string;
    pattern: string;
    attempts: number;
    status: SentRecord['status'];
    statusNote: string;
    bouncedEmails: string[];
    track: SentRecord['track'];
    mode: SentRecord['mode'];
  }> = [
    {
      id: 'seed-01',
      company: 'GitLab',
      domain: 'gitlab.com',
      role: 'Sr. Partner Solutions Manager',
      reqId: 'GH-886331',
      insider: 'Maya Lin',
      insiderTitle: 'VP, Ecosystem & Strategic Alliances',
      pattern: 'first.last',
      attempts: 1,
      status: 'live',
      statusNote: 'Confirmed Live Inbox (Reply)',
      bouncedEmails: [],
      track: 'Corporate / Executive',
      mode: 'already_applied'
    },
    {
      id: 'seed-02',
      company: 'Stripe',
      domain: 'stripe.com',
      role: 'Head of Growth Marketing APAC',
      reqId: 'REQ-90412',
      insider: 'Priya Nair',
      insiderTitle: 'Director, Enterprise Marketing APAC',
      pattern: 'first.last',
      attempts: 1,
      status: 'live',
      statusNote: 'Confirmed Live Inbox (OOO)',
      bouncedEmails: [],
      track: 'Corporate / Executive',
      mode: 'already_applied'
    },
    {
      id: 'seed-03',
      company: 'Databricks',
      domain: 'databricks.com',
      role: 'Director, AI Partner Marketing',
      reqId: 'GH-749201',
      insider: 'Rohan Kulkarni',
      insiderTitle: 'RVP Marketing, APJ',
      pattern: 'first_last',
      attempts: 2,
      status: 'retried',
      statusNote: 'Retried (#2) · Delivered',
      bouncedEmails: ['rohan.kulkarni@databricks.com'],
      track: 'Corporate / Executive',
      mode: 'not_applied'
    },
    {
      id: 'seed-04',
      company: 'Supabase',
      domain: 'supabase.com',
      role: 'Head of AI Native Operations',
      reqId: 'Ashby-9C04',
      insider: 'Daniel Park',
      insiderTitle: 'Head of Developer Growth',
      pattern: 'first@domain',
      attempts: 1,
      status: 'delivered',
      statusNote: 'Delivered',
      bouncedEmails: [],
      track: 'Corporate / Executive',
      mode: 'already_applied'
    },
    {
      id: 'seed-05',
      company: 'Cloudflare',
      domain: 'cloudflare.com',
      role: 'Enterprise GTM Lead',
      reqId: 'GH-551802',
      insider: 'Elena Rostova',
      insiderTitle: 'Director, Global Solutions GTM',
      pattern: 'finitial+last',
      attempts: 1,
      status: 'delivered',
      statusNote: 'Delivered',
      bouncedEmails: [],
      track: 'Corporate / Executive',
      mode: 'not_applied'
    },
    {
      id: 'seed-06',
      company: 'Infosys',
      domain: 'infosys.com',
      role: 'Principal Consultant – GenAI',
      reqId: 'INFSYS-254553',
      insider: 'Vikram Deshmukh',
      insiderTitle: 'Principal Consultant, AI Advisory',
      pattern: 'first.last',
      attempts: 3,
      status: 'dropped',
      statusNote: 'Dropped after 3 bounces · LinkedIn-Only',
      bouncedEmails: ['vikram.deshmukh@infosys.com', 'vikram_deshmukh@infosys.com', 'vdeshmukh@infosys.com'],
      track: 'Corporate / Executive',
      mode: 'not_applied'
    }
  ];

  return seeds.map((s, idx) => {
    const patterns = buildCorporateEmailPatterns(s.insider, s.domain);
    const chosen = patterns.find((p) => p.pattern === s.pattern) || patterns[0];
    const cvFile = s.track === 'Corporate / Executive' ? profile.execCvName : profile.acadCvName;
    const base: SentRecord = {
      ...s,
      activeEmail: chosen.email,
      linkedin: '',
      cvFile,
      emailBody: '',
      linkedinNote: '',
      source: 'Public Repo Sample',
      createdAt: Date.now() - idx * 3600_000
    };
    base.emailBody = buildPlainTextEmail(base, profile);
    base.linkedinNote = buildLinkedInNote(base, profile);
    return base;
  });
}

/**
 * Fetches live public GitHub repository metadata/sample data for demo enrichment.
 * Falls back gracefully to curated public-company records if offline or rate-limited.
 */
export async function fetchPublicRepoSampleJobs(): Promise<
  Array<{ company: string; domain: string; role: string; reqId: string; source: string }>
> {
  try {
    const res = await fetch(
      'https://api.github.com/repos/poteto/hiring-without-whiteboards',
      { headers: { Accept: 'application/vnd.github+json' } }
    );
    if (res.ok) {
      const meta = (await res.json()) as { stargazers_count?: number; full_name?: string };
      const label = `${meta.full_name || 'public/github'} (${meta.stargazers_count || 'open'}★)`;
      return [
        { company: 'Linear', domain: 'linear.app', role: 'Product Growth Lead', reqId: 'PUB-LIN-2026', source: label },
        { company: 'Vercel', domain: 'vercel.com', role: 'Enterprise Solutions Architect', reqId: 'PUB-VCL-418', source: label },
        { company: 'Notion', domain: 'notion.so', role: 'AI Ecosystem Manager', reqId: 'PUB-NOT-902', source: label },
        { company: 'PostHog', domain: 'posthog.com', role: 'Product Marketing Lead', reqId: 'PUB-PHG-115', source: label }
      ];
    }
  } catch {
    // Graceful offline fallback
  }

  return [
    { company: 'Linear', domain: 'linear.app', role: 'Product Growth Lead', reqId: 'PUB-LIN-2026', source: 'Public Sample (Offline Cache)' },
    { company: 'Vercel', domain: 'vercel.com', role: 'Enterprise Solutions Architect', reqId: 'PUB-VCL-418', source: 'Public Sample (Offline Cache)' },
    { company: 'Notion', domain: 'notion.so', role: 'AI Ecosystem Manager', reqId: 'PUB-NOT-902', source: 'Public Sample (Offline Cache)' }
  ];
}
