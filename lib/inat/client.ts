import { TtlCache } from '@/lib/cache';
import { INAT_RATE_LIMIT, getInatApiBase, getServerUserAgent } from '@/lib/config';
import { RequestThrottle } from './throttle';

export { DailyBudgetExceededError } from './throttle';

export class InatApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = 'InatApiError';
  }
}

export class InatRateLimitError extends InatApiError {
  constructor() {
    super('iNaturalist is rate limiting requests right now. Please wait a minute and try again.', 429);
    this.name = 'InatRateLimitError';
  }
}

export type QueryParams = Record<string, string | number | boolean | undefined | null>;

export interface InatClientOptions {
  baseUrl?: string;
  /** Only honoured outside the browser; browsers forbid overriding it. */
  userAgent?: string;
  fetchImpl?: typeof fetch;
  throttle?: RequestThrottle;
  cache?: TtlCache;
  maxRetries?: number;
  maxBackoffMs?: number;
  /** Base delay for exponential back-off when no Retry-After header is sent. */
  backoffBaseMs?: number;
}

/** Parse a Retry-After header (delta-seconds or HTTP date) into ms. */
export function parseRetryAfter(header: string | null, now: number = Date.now()): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const date = Date.parse(header);
  if (!Number.isNaN(date)) return Math.max(0, date - now);
  return null;
}

/** Stable URL (sorted params, empty values dropped) — also the cache key. */
export function buildUrl(baseUrl: string, path: string, params: QueryParams = {}): string {
  const search = new URLSearchParams();
  Object.keys(params)
    .sort()
    .forEach((key) => {
      const value = params[key];
      if (value === undefined || value === null || value === '') return;
      search.append(key, String(value));
    });
  const query = search.toString();
  return `${baseUrl}${path}${query ? `?${query}` : ''}`;
}

/**
 * Polite iNaturalist API client: throttled (≈1 req/s), daily budget, TTL cache,
 * in-flight de-duplication and exponential back-off on HTTP 429.
 */
export class InatClient {
  private readonly baseUrl: string;
  private readonly userAgent?: string;
  private readonly fetchImpl: typeof fetch;
  readonly throttle: RequestThrottle;
  readonly cache: TtlCache;
  private readonly maxRetries: number;
  private readonly maxBackoffMs: number;
  private readonly backoffBaseMs: number;

  constructor(options: InatClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? getInatApiBase()).replace(/\/+$/, '');
    this.userAgent = typeof window === 'undefined' ? options.userAgent : undefined;
    this.fetchImpl = options.fetchImpl ?? ((...args) => fetch(...args));
    this.throttle =
      options.throttle ??
      new RequestThrottle({
        minIntervalMs: INAT_RATE_LIMIT.minIntervalMs,
        dailyLimit: INAT_RATE_LIMIT.dailyLimit,
      });
    this.cache = options.cache ?? new TtlCache();
    this.maxRetries = options.maxRetries ?? INAT_RATE_LIMIT.maxRetries;
    this.maxBackoffMs = options.maxBackoffMs ?? INAT_RATE_LIMIT.maxBackoffMs;
    this.backoffBaseMs = options.backoffBaseMs ?? 2000;
  }

  /** GET JSON with caching. `ttlSeconds` of 0 disables caching (still deduped). */
  getJson<T>(path: string, params: QueryParams, ttlSeconds: number): Promise<T> {
    const url = buildUrl(this.baseUrl, path, params);
    return this.cache.getOrFetch(url, ttlSeconds, () => this.fetchWithRetry<T>(url));
  }

  private async fetchWithRetry<T>(url: string): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (this.userAgent) headers['User-Agent'] = this.userAgent;

    for (let attempt = 0; ; attempt++) {
      const response = await this.throttle.schedule(() => this.fetchImpl(url, { headers }));

      if (response.status === 429) {
        if (attempt >= this.maxRetries) throw new InatRateLimitError();
        const retryAfter = parseRetryAfter(response.headers.get('Retry-After'));
        const backoff = Math.min(
          this.maxBackoffMs,
          retryAfter ?? this.backoffBaseMs * 2 ** attempt
        );
        // Pause the whole queue, not just this request.
        this.throttle.pauseFor(backoff);
        continue;
      }

      if (!response.ok) {
        throw new InatApiError(`iNaturalist API error (HTTP ${response.status})`, response.status);
      }
      return (await response.json()) as T;
    }
  }
}

let defaultClient: InatClient | null = null;

/** Process-wide (server) or tab-wide (browser) shared client. */
export function getInatClient(): InatClient {
  if (!defaultClient) {
    defaultClient = new InatClient({
      userAgent: typeof window === 'undefined' ? getServerUserAgent() : undefined,
    });
  }
  return defaultClient;
}
