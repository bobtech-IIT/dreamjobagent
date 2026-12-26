import { describe, it, expect } from 'vitest';
import { getAdapter, formatFriendlyAiError, ProviderHttpError } from '../ai/adapters';
import { RateLimitQueue } from '../ai/rateLimitQueue';
import { PROVIDER_CATALOG, getActiveModelDisplayLabel } from '../ai/catalog';
import { DEFAULT_BYOK_CONFIG } from '../db/database';

describe('Part 2: BYOK AI Router, Catalog & Rate-Limit Queue', () => {
  it('includes December 2026 Gemini lineup and free-tier providers', () => {
    const geminiIds = PROVIDER_CATALOG.gemini.recommendedModels.map((m) => m.id);
    expect(geminiIds).toContain('gemini-helium');
    expect(geminiIds).toContain('gemini-4-hydrogen');
    expect(geminiIds).toContain('gemini-3.8-flash');
    expect(geminiIds).toContain('gemini-3.5-flash-lite');
    expect(geminiIds).toContain('gemma-4-27b-it');
    expect(geminiIds).toContain('gemini-carbon');
    expect(geminiIds).toContain('gemini-neon');
  });

  it('demo adapter generates deterministic JSON completion offline', async () => {
    const adapter = getAdapter('demo');
    const out = await adapter.generateCompletion(
      'Company: GitLab, Role: Staff PM, ReqID: GH-102, Insider: Maya Lin',
      '',
      { modelId: 'deterministic-template-v1' }
    );
    const parsed = JSON.parse(out) as { emailBody: string; linkedinNote: string };
    expect(parsed.emailBody).toContain('GitLab');
    expect(parsed.linkedinNote).toContain('GH-102');
  });

  it('formats friendly plain-English errors for 401 and 429', () => {
    expect(formatFriendlyAiError(new ProviderHttpError(401, 'Unauthorized'), 'Gemini')).toContain(
      'Invalid API key'
    );
    expect(formatFriendlyAiError(new ProviderHttpError(429, 'Too Many Requests'), 'Groq')).toContain(
      'rate limit'
    );
  });

  it('displays live BYOK status pill label correctly', () => {
    expect(getActiveModelDisplayLabel(DEFAULT_BYOK_CONFIG).label).toBe('Mode: Demo (Add Free Key)');
    expect(
      getActiveModelDisplayLabel({
        ...DEFAULT_BYOK_CONFIG,
        provider: 'gemini',
        modelId: 'gemini-4-hydrogen',
        hasKey: true
      }).label
    ).toBe('AI: Gemini 4 Hydrogen (Free)');
  });

  it('retries HTTP 429 with exponential backoff in RateLimitQueue', async () => {
    let calls = 0;
    const sleeps: number[] = [];
    const queue = new RateLimitQueue({
      delayMs: 0,
      backoffScheduleMs: [2000, 4000, 8000],
      sleepFn: async (ms) => {
        sleeps.push(ms);
      }
    });

    const res = await queue.runBatch(['job-1'], async () => {
      calls += 1;
      if (calls < 3) throw new ProviderHttpError(429, 'Rate limit');
      return 'ok';
    });

    expect(res[0].result).toBe('ok');
    expect(res[0].attempts).toBe(3);
    expect(sleeps).toEqual([2000, 4000]);
  });
});
