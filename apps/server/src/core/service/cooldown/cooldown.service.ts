import type { RedisClientType } from '@keyv/redis';
import type { Cache } from 'cache-manager';

import { CooldownException } from '@exception/cooldown.exception';
import KeyvRedis from '@keyv/redis';
import { Logger } from '@nestjs/common';

import type { ICooldownService } from './cooldown.service.interface';
import type { CooldownPolicy, CooldownState } from './cooldown.type';

import { ACQUIRE_SCRIPT, RELEASE_SCRIPT } from './cooldown.constant';

export abstract class CooldownService implements ICooldownService {
  private readonly logger = new Logger(CooldownService.name);
  private readonly store: KeyvRedis<unknown>;
  protected abstract readonly policy: CooldownPolicy;

  protected constructor(protected readonly cache: Cache) {
    const store: unknown = cache.stores[0]?.store;

    const isKeyvRedisStore = store instanceof KeyvRedis;

    if (!isKeyvRedisStore) throw new Error('CooldownService requires a Redis-backed cache store');

    this.store = store;
  }

  async acquire(subject: string): Promise<boolean> {
    const attempt = await this.acquireAttempt(subject);

    return attempt > 0;
  }

  async release(subject: string, acquiredUntil?: number): Promise<void> {
    // 0 = unconditional (see RELEASE_SCRIPT); a real `until` is epoch ms, never 0.
    await this.runScript(RELEASE_SCRIPT, subject, [
      Date.now(),
      this.policy.resetMs,
      acquiredUntil ?? 0,
    ]);
  }

  async remaining(subject: string): Promise<number> {
    const { until } = await this.read(subject);

    return Math.ceil(Math.max(0, until - Date.now()) / 1_000);
  }

  async run<T>(subject: string, action: () => T | Promise<T>): Promise<T> {
    const acquiredUntil = await this.acquireAttempt(subject);

    // max(1): the cooldown may have just expired between the two reads
    if (!acquiredUntil) throw new CooldownException(Math.max(1, await this.remaining(subject)));

    try {
      return await action();
    } catch (error) {
      await this.release(subject, acquiredUntil).catch((releaseError) =>
        // The action's failure is the one to surface; a failed release only
        // means the cooldown stands, so log it instead of masking the original.
        this.logger.error(`Failed to release cooldown for ${subject}`, releaseError),
      );

      throw error;
    }
  }

  /** Hook: canonicalize the subject before it is used in a key (e.g. lowercase an email). */
  protected normalizeSubject(subject: string): string {
    return subject;
  }

  /** Runs the acquire script; returns the attempt's `until` token, or 0 when refused. */
  private async acquireAttempt(subject: string): Promise<number> {
    const { baseMs, factor = 2, maxMs, resetMs } = this.policy;

    const result = await this.runScript(ACQUIRE_SCRIPT, subject, [
      Date.now(),
      baseMs,
      maxMs,
      factor,
      resetMs,
    ]);

    return typeof result === 'number' ? result : 0;
  }

  private key(subject: string): string {
    return `cooldown:${this.policy.name}:${this.normalizeSubject(subject)}`;
  }

  private async read(subject: string): Promise<CooldownState> {
    const response = await this.cache.get<CooldownState>(this.key(subject));

    return response ?? { count: 0, until: 0 };
  }

  private async runScript(
    script: string,
    subject: string,
    args: (string | number)[],
  ): Promise<unknown> {
    // getClient() connects first if needed.
    const client = (await this.store.getClient()) as RedisClientType;

    return client.eval(script, {
      arguments: args.map(String),
      // Lua bypasses Keyv, so the namespace has to be added here.
      keys: [this.store.createKeyPrefix(this.key(subject), this.store.namespace)],
    });
  }
}
