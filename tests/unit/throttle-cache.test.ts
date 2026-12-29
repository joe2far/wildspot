import { describe, expect, it } from 'vitest';
import { RequestThrottle, DailyBudgetExceededError } from '@/lib/inat/throttle';
import { TtlCache } from '@/lib/cache';

/** Fake clock whose sleep() advances time instantly. */
function fakeClock(start = Date.UTC(2026, 11, 29, 12)) {
  const clock = {
    t: start,
    sleeps: [] as number[],
    now: () => clock.t,
    sleep: async (ms: number) => {
      clock.sleeps.push(ms);
      clock.t += ms;
    },
  };
  return clock;
}

describe('RequestThrottle', () => {
  it('starts at most one request per interval, in order', async () => {
    const clock = fakeClock();
    const throttle = new RequestThrottle({ minIntervalMs: 1000, dailyLimit: 100, ...clock });
    const starts: number[] = [];
    await Promise.all(
      [1, 2, 3, 4].map((n) => throttle.schedule(async () => starts.push(clock.t) && n))
    );
    expect(starts.map((t) => t - starts[0])).toEqual([0, 1000, 2000, 3000]);
  });

  it('pauses the whole queue after pauseFor (429 back-off)', async () => {
    const clock = fakeClock();
    const throttle = new RequestThrottle({ minIntervalMs: 1000, dailyLimit: 100, ...clock });
    await throttle.schedule(async () => undefined);
    const start = clock.t;
    throttle.pauseFor(30_000);
    await throttle.schedule(async () => undefined);
    expect(clock.t - start).toBe(30_000);
  });

  it('enforces the daily budget and resets the next UTC day', async () => {
    const clock = fakeClock();
    const throttle = new RequestThrottle({ minIntervalMs: 0, dailyLimit: 2, ...clock });
    await throttle.schedule(async () => 1);
    await throttle.schedule(async () => 2);
    await expect(throttle.schedule(async () => 3)).rejects.toBeInstanceOf(DailyBudgetExceededError);
    expect(throttle.usedToday).toBe(2);
    clock.t += 24 * 3600 * 1000;
    await expect(throttle.schedule(async () => 4)).resolves.toBe(4);
  });
});

describe('TtlCache', () => {
  it('returns cached values until the TTL expires', async () => {
    let now = 0;
    const cache = new TtlCache({ now: () => now });
    let calls = 0;
    const fetchFn = async () => ++calls;
    expect(await cache.getOrFetch('k', 60, fetchFn)).toBe(1);
    now = 59_000;
    expect(await cache.getOrFetch('k', 60, fetchFn)).toBe(1);
    now = 60_000;
    expect(await cache.getOrFetch('k', 60, fetchFn)).toBe(2);
  });

  it('de-duplicates concurrent in-flight requests', async () => {
    const cache = new TtlCache();
    let calls = 0;
    let release!: (v: string) => void;
    const fetchFn = () => {
      calls++;
      return new Promise<string>((resolve) => (release = resolve));
    };
    const a = cache.getOrFetch('k', 60, fetchFn);
    const b = cache.getOrFetch('k', 60, fetchFn);
    release('value');
    expect(await Promise.all([a, b])).toEqual(['value', 'value']);
    expect(calls).toBe(1);
  });

  it('does not cache failures', async () => {
    const cache = new TtlCache();
    await expect(cache.getOrFetch('k', 60, async () => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
    expect(await cache.getOrFetch('k', 60, async () => 'ok')).toBe('ok');
  });

  it('evicts the oldest entries beyond maxEntries', () => {
    const cache = new TtlCache({ maxEntries: 2 });
    cache.set('a', 1, 60);
    cache.set('b', 2, 60);
    cache.set('c', 3, 60);
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('c')).toBe(3);
    expect(cache.size).toBe(2);
  });
});
