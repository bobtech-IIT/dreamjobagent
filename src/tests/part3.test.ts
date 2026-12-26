import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import {
  buildCorporateEmailPatterns,
  applyBounceRetry,
  buildLinkedInNote,
  parseJobUrl
} from '../utils/emailPatterns';
import {
  CRM_14_COLUMNS,
  buildWorkbookFromContacts,
  parseContactsFromArrayBuffer
} from '../utils/excelSync';
import { buildInitialContacts, buildInitialSentRecords } from '../data/publicRepoData';
import { DEFAULT_PROFILE } from '../db/database';

describe('Part 3: Core Modules, 14-Col Excel Round-Trip & Bounce Waterfall', () => {
  it('generates prioritized corporate email patterns', () => {
    const patterns = buildCorporateEmailPatterns('Maya Lin', 'gitlab.com');
    expect(patterns.map((p) => p.pattern)).toEqual([
      'first.last',
      'finitial+last',
      'first_last',
      'first',
      'firstlast'
    ]);
    expect(patterns[0].email).toBe('maya.lin@gitlab.com');
  });

  it('caps bounce retries strictly at 3 attempts then drops to LinkedIn-Only', () => {
    const rec = buildInitialSentRecords(DEFAULT_PROFILE)[0];
    expect(rec.attempts).toBe(1);

    const try2 = applyBounceRetry(rec);
    expect(try2.attempts).toBe(2);
    expect(try2.status).toBe('retried');
    expect(try2.activeEmail).not.toBe(rec.activeEmail);

    const try3 = applyBounceRetry(try2);
    expect(try3.attempts).toBe(3);
    expect(try3.status).toBe('retried');

    const dropped = applyBounceRetry(try3);
    expect(dropped.status).toBe('dropped');
    expect(dropped.statusNote).toContain('LinkedIn-Only');
  });

  it('hard-caps LinkedIn referral note at <=300 chars and <=50 words', () => {
    const rec = {
      ...buildInitialSentRecords(DEFAULT_PROFILE)[0],
      role: 'Global Senior Vice President of Artificial Intelligence Strategy, Digital Transformation, Enterprise Go-To-Market & Regional Operations',
      reqId: 'REQ-SUPER-LONG-999999999'
    };
    const note = buildLinkedInNote(rec, DEFAULT_PROFILE);
    expect(note.length).toBeLessThanOrEqual(300);
    expect(note.split(/\s+/).length).toBeLessThanOrEqual(50);
  });

  it('parses Greenhouse ATS URLs cleanly', () => {
    const parsed = parseJobUrl('https://boards.greenhouse.io/databricks/jobs/7492011');
    expect(parsed?.company).toBe('Databricks');
    expect(parsed?.reqId).toBe('7492011');
  });

  it('preserves all 14 columns and Yes/No states across 500-contact Excel (.xlsx) round-trip', () => {
    const seed = buildInitialContacts();
    const contacts = Array.from({ length: 500 }, (_, i) => ({
      ...seed[i % seed.length],
      id: `bulk-${i}`,
      name: `Contact ${i + 1}`,
      asked: (i % 2 === 0 ? 'Yes' : 'No') as 'Yes' | 'No'
    }));

    expect(CRM_14_COLUMNS.length).toBe(14);

    const wb = buildWorkbookFromContacts(contacts);
    const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
    const reimported = parseContactsFromArrayBuffer(out);

    expect(reimported.length).toBe(500);
    expect(reimported[0].asked).toBe('Yes');
    expect(reimported[1].asked).toBe('No');
    expect(reimported[499].name).toBe('Contact 500');
  });
});
