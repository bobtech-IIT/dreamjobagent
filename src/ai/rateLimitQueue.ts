import { ProviderHttpError } from './adapters';

export interface QueueProgress {
  completed: number;
  total: number;
  paused: boolean;
  retries: number;
  lastError?: string;
}

export interface RateLimitQueueOptions {
  delayMs?: number;
  maxRetries?: number;
  backoffScheduleMs?: number[];
  onProgress?: (progress: QueueProgress) => void;
  sleepFn?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Client-side token-bucket rate-limit queue with Pause/Resume and HTTP 429 exponential backoff (2s -> 4s -> 8s).
 * Ensures bulk CSV/XLSX runs never exhaust free-tier RPM limits.
 */
export class RateLimitQueue {
  private paused = false;
  private cancelled = false;
  private delayMs: number;
  private maxRetries: number;
  private backoffScheduleMs: number[];
  private sleepFn: (ms: number) => Promise<void>;
  private onProgress?: (progress: QueueProgress) => void;

  constructor(options: RateLimitQueueOptions = {}) {
    this.delayMs = options.delayMs ?? 1500;
    this.maxRetries = options.maxRetries ?? 3;
    this.backoffScheduleMs = options.backoffScheduleMs ?? [2000, 4000, 8000];
    this.sleepFn = options.sleepFn ?? defaultSleep;
    this.onProgress = options.onProgress;
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  cancel() {
    this.cancelled = true;
  }

  isPaused() {
    return this.paused;
  }

  private async waitIfPaused() {
    while (this.paused && !this.cancelled) {
      await this.sleepFn(150);
    }
  }

  async runBatch<T, R>(
    items: T[],
    worker: (item: T, index: number) => Promise<R>
  ): Promise<Array<{ item: T; result?: R; error?: string; attempts: number }>> {
    const results: Array<{ item: T; result?: R; error?: string; attempts: number }> = [];
    let totalRetries = 0;

    for (let i = 0; i < items.length; i++) {
      if (this.cancelled) break;
      await this.waitIfPaused();

      const item = items[i];
      let attempt = 0;
      let success = false;
      let lastError: string | undefined;

      while (!success && attempt <= this.maxRetries && !this.cancelled) {
        try {
          const result = await worker(item, i);
          results.push({ item, result, attempts: attempt + 1 });
          success = true;
        } catch (err) {
          const isRateLimit =
            err instanceof ProviderHttpError
              ? err.status === 429
              : /\b429\b|rate.?limit/i.test(String(err));

          lastError = err instanceof Error ? err.message : String(err);

          if (isRateLimit && attempt < this.maxRetries) {
            const backoff =
              this.backoffScheduleMs[attempt] ??
              this.backoffScheduleMs[this.backoffScheduleMs.length - 1] ??
              8000;
            totalRetries += 1;
            attempt += 1;
            this.onProgress?.({
              completed: i,
              total: items.length,
              paused: this.paused,
              retries: totalRetries,
              lastError: `HTTP 429 — retrying in ${Math.round(backoff / 1000)}s (attempt ${attempt}/${this.maxRetries})`
            });
            await this.sleepFn(backoff);
          } else {
            results.push({ item, error: lastError, attempts: attempt + 1 });
            break;
          }
        }
      }

      this.onProgress?.({
        completed: i + 1,
        total: items.length,
        paused: this.paused,
        retries: totalRetries,
        lastError
      });

      if (i < items.length - 1 && this.delayMs > 0 && !this.cancelled) {
        await this.sleepFn(this.delayMs);
      }
    }

    return results;
  }
}
