/**
 * Describes one kind of cooldown. Define one constant per use case
 * (see email-verification.cooldown.service.ts).
 */
interface CooldownPolicy {
  /** First wait, in ms. */
  readonly baseMs: number;

  /** Growth per attempt. Defaults to 2 (1, 2, 4, 8...). */
  readonly factor?: number;

  /** Upper bound for the wait, in ms. */
  readonly maxMs: number;

  /** Unique per use case; becomes part of the Redis key. */
  readonly name: string;

  /** Quiet period after the last attempt that resets the backoff, in ms. */
  readonly resetMs: number;
}

interface CooldownState {
  count: number; // attempts in the current window
  until: number; // epoch ms: the next attempt is allowed at this time
}

export type { CooldownPolicy, CooldownState };
