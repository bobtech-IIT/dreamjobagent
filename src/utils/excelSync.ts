import * as XLSX from 'xlsx';
import type { LinkedInContact } from '../types';

/**
 * Standardized 14-Column Excel (.xlsx) & CSV Schema (PRD Section 5).
 * Order and header names are exact for 100% bi-directional Excel / Google Sheets round-trip fidelity.
 */
export const CRM_14_COLUMNS = [
  'Company',
  'Employee Name',
  'Title / Headline',
  'Location',
  'Mutual Connections',
  'Shortlist Status',
  'Target Role & Job ID',
  'Asked for Reference',
  'Message A',
  'Message B',
  'Email ID',
  'Job Link',
  'LinkedIn Profile Link',
  'Response'
] as const;

export function contactToRow(c: LinkedInContact): Record<(typeof CRM_14_COLUMNS)[number], string | number> {
  return {
    Company: c.company || '',
    'Employee Name': c.name || '',
    'Title / Headline': c.title || '',
    Location: c.location || '',
    'Mutual Connections': Number(c.mutuals || 0),
    'Shortlist Status': c.status || 'Pool',
    'Target Role & Job ID': c.role || '',
    'Asked for Reference': c.asked === 'Yes' ? 'Yes' : 'No',
    'Message A': c.msgA || '',
    'Message B': c.msgB || '',
    'Email ID': c.email || '',
    'Job Link': c.jobLink || '',
    'LinkedIn Profile Link': c.profileUrl || '',
    Response: c.response || ''
  };
}

export function buildWorkbookFromContacts(contacts: LinkedInContact[]): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  // Summary Sheet
  const companies = Array.from(new Set(contacts.map((c) => c.company))).sort();
  const summaryRows = [
    ['Company', 'Total Contacts', 'Top Shortlist', 'Asked (Yes)', 'Remaining (No)', 'Responses'],
    ...companies.map((comp) => {
      const sub = contacts.filter((c) => c.company === comp);
      const shortlist = sub.filter((c) => c.status === 'Top Shortlist').length;
      const yes = sub.filter((c) => c.asked === 'Yes').length;
      const responses = sub.filter((c) => (c.response || '').trim().length > 0).length;
      return [comp, sub.length, shortlist, yes, sub.length - yes, responses];
    })
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  // Master 14-Column All_Contacts Sheet
  const rows = contacts.map((c) => CRM_14_COLUMNS.map((col) => contactToRow(c)[col]));
  const wsAll = XLSX.utils.aoa_to_sheet([[...CRM_14_COLUMNS], ...rows]);
  XLSX.utils.book_append_sheet(wb, wsAll, 'All_Contacts');

  return wb;
}

export function exportContactsToXlsx(contacts: LinkedInContact[], filename?: string): void {
  const wb = buildWorkbookFromContacts(contacts);
  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, filename || `OMG_Agent_CRM_14Col_${dateStr}.xlsx`);
}

export function parseContactsFromArrayBuffer(buffer: ArrayBuffer): LinkedInContact[] {
  const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
  const targetSheet =
    wb.SheetNames.find((n) => n.toLowerCase() === 'all_contacts') ||
    wb.SheetNames.find((n) => n.toLowerCase() !== 'summary') ||
    wb.SheetNames[0];

  if (!targetSheet) return [];

  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[targetSheet], {
    defval: ''
  });

  const contacts: LinkedInContact[] = [];
  json.forEach((row, idx) => {
    const company = String(row['Company'] ?? row['company'] ?? '').trim();
    const name = String(row['Employee Name'] ?? row['Name'] ?? row['name'] ?? '').trim();
    if (!company || !name) return;

    const rawStatus = String(row['Shortlist Status'] ?? 'Pool').trim();
    const status: LinkedInContact['status'] = /top/i.test(rawStatus)
      ? 'Top Shortlist'
      : /backup/i.test(rawStatus)
        ? 'Backup'
        : 'Pool';

    const asked: LinkedInContact['asked'] = /^yes$/i.test(
      String(row['Asked for Reference'] ?? 'No').trim()
    )
      ? 'Yes'
      : 'No';

    contacts.push({
      id: `imp-${Date.now()}-${idx}`,
      company,
      name,
      title: String(row['Title / Headline'] ?? row['Title'] ?? '').trim(),
      location: String(row['Location'] ?? '').trim(),
      mutuals: Number(row['Mutual Connections'] ?? 0) || 0,
      status,
      role: String(row['Target Role & Job ID'] ?? row['Role'] ?? '').trim(),
      asked,
      msgA: String(row['Message A'] ?? '').trim(),
      msgB: String(row['Message B'] ?? '').trim(),
      email: String(row['Email ID'] ?? row['Email'] ?? '').trim(),
      jobLink: String(row['Job Link'] ?? '').trim(),
      profileUrl: String(row['LinkedIn Profile Link'] ?? '').trim(),
      response: String(row['Response'] ?? '').trim()
    });
  });

  return contacts;
}
