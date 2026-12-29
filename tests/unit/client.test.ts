// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { InatClient, InatRateLimitError, InatApiError, parseRetryAfter, buildUrl } from '@/lib/inat/client';
import { RequestThrottle } from '@/lib/inat/throttle';

function setup(responses: Array<() => Response>, opts: { userAgent?: string } = {}) {
  const clock = { t: 0 };
  const sleeps: number[] = [];
  const throttle = new RequestThrottle({
    minIntervalMs: 1000,
    dailyLimit: 100,
    now: () => clock.t,
    sleep: async (ms) => {
      sleeps.push(ms);
      clock.t += ms;
    },
  });
  const fetchImpl = vi.fn(async () => {
    const next = responses.shift();
    if (!next) throw new Error('unexpected request');
    return next();
  });
  const client = new InatClient({
    baseUrl: 'https://api.example.test/v1',
    fetchImpl: fetchImpl as unknown as typeof fetch,
    throttle,
    userAgent: opts.userAgent,
  });
  return { client, fetchImpl, sleeps, clock };
}

const ok = (body: unknown) => () => new Response(JSON.stringify(body), { status: 200 });
const tooMany = (retryAfter?: string) => () =>
  new Response('slow down', { status: 429, headers: retryAfter ? { 'Retry-After': retryAfter } : {} });

describe('InatClient 429 handling', () => {
  it('honours Retry-After, pauses, then succeeds', async () => {
    const { client, fetchImpl, clock } = setup([tooMany('7'), ok({ results: [1] })]);
    await expect(client.getJson('/observations', { a: 1 }, 60)).resolves.toEqual({ results: [1] });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(clock.t).toBeGreaterThanOrEqual(7000);
  });

  it('backs off exponentially without Retry-After and gives up with a visible error', async () => {
    const { client, fetchImpl, sleeps } = setup([tooMany(), tooMany(), tooMany(), tooMany()]);
    await expect(client.getJson('/observations', {}, 60)).rejects.toBeInstanceOf(InatRateLimitError);
    expect(fetchImpl).toHaveBeenCalledTimes(4); // 1 + 3 retries
    expect(sleeps).toEqual([2000, 4000, 8000]);
  });

  it('does not cache errors and surfaces non-429 HTTP failures', async () => {
    const { client } = setup([() => new Response('', { status: 503 }), ok({ results: [] })]);
    await expect(client.getJson('/x', {}, 60)).rejects.toEqual(expect.any(InatApiError));
    await expect(client.getJson('/x', {}, 60)).resolves.toEqual({ results: [] });
  });
});

describe('InatClient caching, dedupe and headers', () => {
  it('serves repeat requests from cache and de-duplicates concurrent ones', async () => {
    const { client, fetchImpl } = setup([ok({ n: 1 })]);
    const [a, b] = await Promise.all([
      client.getJson('/taxa/autocomplete', { q: 'fox', per_page: 10 }, 60),
      client.getJson('/taxa/autocomplete', { per_page: 10, q: 'fox' }, 60),
    ]);
    const c = await client.getJson('/taxa/autocomplete', { q: 'fox', per_page: 10 }, 60);
    expect(a).toEqual({ n: 1 });
    expect(b).toBe(a);
    expect(c).toBe(a);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('throttles distinct requests to ~1 per second', async () => {
    const { client, clock } = setup([ok(1), ok(2), ok(3)]);
    await Promise.all([client.getJson('/a', {}, 0), client.getJson('/b', {}, 0), client.getJson('/c', {}, 0)]);
    expect(clock.t).toBe(2000);
  });

  it('sends an identifying User-Agent on the server', async () => {
    const { client, fetchImpl } = setup([ok({})], { userAgent: 'WildSpot/test' });
    await client.getJson('/x', {}, 0);
    const init = (fetchImpl.mock.calls[0] as unknown[])[1] as RequestInit;
    expect((init.headers as Record<string, string>)['User-Agent']).toBe('WildSpot/test');
  });

  it('builds stable URLs and parses Retry-After dates', () => {
    expect(buildUrl('https://h/v1', '/o', { b: 2, a: 'x y', c: undefined, d: '' })).toBe('https://h/v1/o?a=x+y&b=2');
    expect(parseRetryAfter('5')).toBe(5000);
    expect(parseRetryAfter(new Date(10_000).toUTCString(), 4000)).toBe(6000);
    expect(parseRetryAfter('garbage')).toBeNull();
  });
});
