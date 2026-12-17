import type { Cache } from 'cache-manager';

import { CooldownException } from '@exception/cooldown.exception';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject } from '@nestjs/common';

import type { ICooldownService } from './cooldown.service.interface';
import type { CooldownPolicy, CooldownState } from './cooldown.type';

export abstract class CooldownService implements ICooldownService {
  @Inject(CACHE_MANAGER)
  protected readonly cache!: Cache;

  protected abstract readonly policy: CooldownPolicy;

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

  async acquire(subject: string): Promise<boolean> {
    const state = await this.read(subject);
    if (state.until > Date.now()) return false;

    const { baseMs, maxMs, resetMs, factor = 2 } = this.policy;
    const delay = Math.min(baseMs * factor ** state.count, maxMs);

    // The value's TTL is the quiet period; when it expires, the backoff starts over.
    await this.cache.set<CooldownState>(
      this.key(subject),
      {
        count: state.count + 1,
        until: Date.now() + delay,
      },
      resetMs,
    );

    return true;
  }

  async remaining(subject: string): Promise<number> {
    const { until } = await this.read(subject);

    return Math.ceil(Math.max(0, until - Date.now()) / 1_000);
  }

  async release(subject: string): Promise<void> {
    const { count } = await this.read(subject);

    if (count <= 1) {
      await this.cache.del(this.key(subject));
      return;
    }

    await this.cache.set<CooldownState>(
      this.key(subject),
      { count: count - 1, until: 0 },
      this.policy.resetMs,
    );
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
}
