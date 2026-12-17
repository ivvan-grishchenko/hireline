export interface ICooldownService {
  /** Returns true and starts the next cooldown, or false if still cooling down. */
  acquire(subject: string): Promise<boolean>;

  /** Whole seconds until the next attempt is allowed (0 = allowed now). */
  remaining(subject: string): Promise<number>;

  /** Give an attempt back, e.g. because the action failed on our side. */
  release(subject: string): Promise<void>;

  /**
   * Acquire, run `action`, and give the attempt back if it throws.
   * Throws CooldownActiveException (429 with `retryAfter`) while cooling down.
   */
  run<T>(subject: string, action: () => Promise<T>): Promise<T>;
}
