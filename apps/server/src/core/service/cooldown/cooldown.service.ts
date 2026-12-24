import type { RedisClientType } from '@keyv/redis';
import type { Cache } from 'cache-manager';

import { CooldownException } from '@exception/cooldown.exception';
import KeyvRedis from '@keyv/redis';

import type { ICooldownService } from './cooldown.service.interface';
import type { CooldownPolicy, CooldownState } from './cooldown.type';

import { ACQUIRE_SCRIPT, RELEASE_SCRIPT } from './cooldown.constant';

export abstract class CooldownService implements ICooldownService {
  private readonly store: KeyvRedis<unknown>;
  protected abstract readonly policy: CooldownPolicy;

  protected constructor(protected readonly cache: Cache) {
    const store: unknown = cache.stores[0]?.store;

    const isKeyvRedisStore = store instanceof KeyvRedis;

    if (!isKeyvRedisStore) throw new Error('CooldownService requires a Redis-backed cache store');

    this.store = store;
  }

  async acquire(subject: string): Promise<boolean> {
    const { baseMs, factor = 2, maxMs, resetMs } = this.policy;

    const result = await this.runScript(ACQUIRE_SCRIPT, subject, [
      Date.now(),
      baseMs,
      maxMs,
      factor,
      resetMs,
    ]);

    return result === 1;
  }

  async release(subject: string): Promise<void> {
    await this.runScript(RELEASE_SCRIPT, subject, [Date.now(), this.policy.resetMs]);
  }

  async remaining(subject: string): Promise<number> {
    const { until } = await this.read(subject);

    return Math.ceil(Math.max(0, until - Date.now()) / 1_000);
  }

  async run<T>(subject: string, action: () => Promise<T>): Promise<T> {
    const acquired = await this.acquire(subject);

    // max(1): the cooldown may have just expired between the two reads
    if (!acquired) throw new CooldownException(Math.max(1, await this.remaining(subject)));

    try {
      return await action();
    } catch (error) {
      await this.release(subject);
      throw error;
    }
  }

  /** Hook: canonicalize the subject before it is used in a key (e.g. lowercase an email). */
  protected normalizeSubject(subject: string): string {
    return subject;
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
