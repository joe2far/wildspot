/**
 * Serialises request start times so that at most one request starts per
 * `minIntervalMs`, supports a global pause (used for 429 back-off) and a
 * per-UTC-day request budget.
 */

export class DailyBudgetExceededError extends Error {
  constructor() {
    super('WildSpot has reached its daily iNaturalist request budget. Please try again tomorrow.');
    this.name = 'DailyBudgetExceededError';
  }
}

export interface ThrottleOptions {
  minIntervalMs: number;
  dailyLimit: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class RequestThrottle {
  private readonly minIntervalMs: number;
  private readonly dailyLimit: number;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;

  private tail: Promise<void> = Promise.resolve();
  private lastStart = Number.NEGATIVE_INFINITY;
  private pausedUntil = 0;
  private day = '';
  private dayCount = 0;

  constructor(options: ThrottleOptions) {
    this.minIntervalMs = options.minIntervalMs;
    this.dailyLimit = options.dailyLimit;
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? defaultSleep;
  }

  /** Requests started so far today (UTC). */
  get usedToday(): number {
    return this.currentDay() === this.day ? this.dayCount : 0;
  }

  /** Delay all future request starts until at least `now + ms`. */
  pauseFor(ms: number): void {
    this.pausedUntil = Math.max(this.pausedUntil, this.now() + ms);
  }

  /** Run `task` once its slot comes up. Slots are FIFO. */
  schedule<T>(task: () => Promise<T>): Promise<T> {
    const slot = this.tail.then(() => this.waitForSlot());
    // Keep the chain alive even if a slot is rejected (budget exceeded).
    this.tail = slot.catch(() => undefined);
    return slot.then(task);
  }

  private currentDay(): string {
    return new Date(this.now()).toISOString().slice(0, 10);
  }

  private async waitForSlot(): Promise<void> {
    for (;;) {
      const earliest = Math.max(this.lastStart + this.minIntervalMs, this.pausedUntil);
      const wait = earliest - this.now();
      if (wait <= 0) break;
      await this.sleep(wait);
    }

    const today = this.currentDay();
    if (today !== this.day) {
      this.day = today;
      this.dayCount = 0;
    }
    if (this.dayCount >= this.dailyLimit) {
      throw new DailyBudgetExceededError();
    }
    this.dayCount += 1;
    this.lastStart = this.now();
  }
}
