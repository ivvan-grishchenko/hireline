export interface ICooldownService {
  /** Returns true and starts the next cooldown, or false if still cooling down. */
  acquire(subject: string): Promise<boolean>;

  /**
   * Give an attempt back, e.g. because the action failed on our side.
   * `acquiredUntil` is the token returned for that attempt: when given, the
   * release is a no-op if a later attempt has since taken over the cooldown.
   */
  release(subject: string, acquiredUntil?: number): Promise<void>;

  /** Whole seconds until the next attempt is allowed (0 = allowed now). */
  remaining(subject: string): Promise<number>;

  /**
   * Acquire, run `action`, and give the attempt back if it throws.
   * Throws CooldownException (429 with `retryAfter`) while cooling down.
   */
  run<T>(subject: string, action: () => T | Promise<T>): Promise<T>;
}
