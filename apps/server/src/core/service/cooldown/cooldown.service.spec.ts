import type { Mock } from 'vitest';

import { CooldownException } from '@exception/cooldown.exception';
import { faker } from '@faker-js/faker';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CooldownPolicy, CooldownState } from './cooldown.type';

import { CooldownService } from './cooldown.service';

const NOW = new Date('2026-11-02T18:30:00.000Z');
const NOW_MS = NOW.getTime();

const DEFAULT_POLICY: CooldownPolicy = {
  baseMs: 1_000,
  factor: 2,
  maxMs: 10_000,
  name: 'test',
  resetMs: 60_000,
};

type CacheStub = {
  del: Mock<(key: string) => Promise<boolean>>;
  get: Mock<(key: string) => Promise<CooldownState | undefined>>;
  set: Mock<(key: string, value: CooldownState, ttl?: number) => Promise<CooldownState>>;
  store: Map<string, CooldownState>;
};

const createCache = (): CacheStub => {
  const store = new Map<string, CooldownState>();

  return {
    del: vi.fn<(key: string) => Promise<boolean>>(async (key) => store.delete(key)),
    get: vi.fn<(key: string) => Promise<CooldownState | undefined>>(async (key) => store.get(key)),
    set: vi.fn<(key: string, value: CooldownState, ttl?: number) => Promise<CooldownState>>(
      async (key, value) => {
        store.set(key, value);

        return value;
      },
    ),
    store,
  };
};

class StubCooldownService extends CooldownService {
  protected readonly policy: CooldownPolicy;

  constructor(policy: CooldownPolicy = DEFAULT_POLICY) {
    super();
    this.policy = policy;
  }
}

class LowercaseCooldownService extends StubCooldownService {
  protected override normalizeSubject(subject: string): string {
    return subject.toLowerCase();
  }
}

const attachCache = (service: CooldownService, cache: CacheStub): void => {
  Object.defineProperty(service, 'cache', { configurable: true, value: cache, writable: true });
};

const createService = (cache: CacheStub, policy: CooldownPolicy = DEFAULT_POLICY) => {
  const service = new StubCooldownService(policy);

  attachCache(service, cache);

  return service;
};

const keyFor = (subject: string) => `cooldown:test:${subject}`;

describe('CooldownService', () => {
  let cache: CacheStub;
  let unit: StubCooldownService;
  let subject: string;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);

    cache = createCache();
    unit = createService(cache);
    subject = faker.string.uuid();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('acquire', () => {
    it('starts the cooldown on the first attempt', async () => {
      await expect(unit.acquire(subject)).resolves.toBe(true);

      expect(cache.store.get(keyFor(subject))).toEqual({ count: 1, until: NOW_MS + 1_000 });
      expect(cache.set).toHaveBeenCalledWith(
        keyFor(subject),
        { count: 1, until: NOW_MS + 1_000 },
        DEFAULT_POLICY.resetMs,
      );
    });

    it('refuses while the cooldown is still running', async () => {
      await unit.acquire(subject);

      await expect(unit.acquire(subject)).resolves.toBe(false);

      expect(cache.set).toHaveBeenCalledTimes(1);
      expect(cache.store.get(keyFor(subject))).toEqual({ count: 1, until: NOW_MS + 1_000 });
    });

    it('lengthens the delay by the factor after the previous cooldown expires', async () => {
      await unit.acquire(subject);
      vi.setSystemTime(new Date(NOW_MS + 1_000));

      await expect(unit.acquire(subject)).resolves.toBe(true);

      expect(cache.store.get(keyFor(subject))).toEqual({ count: 2, until: NOW_MS + 1_000 + 2_000 });
    });

    it('caps the delay at maxMs', async () => {
      cache.store.set(keyFor(subject), { count: 10, until: NOW_MS - 1 });

      await expect(unit.acquire(subject)).resolves.toBe(true);

      expect(cache.store.get(keyFor(subject))).toEqual({ count: 11, until: NOW_MS + 10_000 });
    });

    it('defaults the factor to 2 when the policy does not set one', async () => {
      const { factor: _factor, ...policyWithoutFactor } = DEFAULT_POLICY;
      const service = createService(cache, policyWithoutFactor);

      await service.acquire(subject);
      vi.setSystemTime(new Date(NOW_MS + 1_000));
      await service.acquire(subject);

      expect(cache.store.get(keyFor(subject))).toEqual({ count: 2, until: NOW_MS + 1_000 + 2_000 });
    });

    it('uses a custom factor when the policy sets one', async () => {
      const service = createService(cache, { ...DEFAULT_POLICY, factor: 3 });

      await service.acquire(subject);
      vi.setSystemTime(new Date(NOW_MS + 1_000));
      await service.acquire(subject);

      expect(cache.store.get(keyFor(subject))).toEqual({ count: 2, until: NOW_MS + 1_000 + 3_000 });
    });

    it('normalizes the subject in the cache key when a subclass overrides the hook', async () => {
      const service = new LowercaseCooldownService();

      attachCache(service, cache);

      await service.acquire('USER@EXAMPLE.COM');

      expect(cache.store.get('cooldown:test:user@example.com')).toEqual({
        count: 1,
        until: NOW_MS + 1_000,
      });
    });
  });

  describe('remaining', () => {
    it('returns 0 when nothing is stored', async () => {
      await expect(unit.remaining(subject)).resolves.toBe(0);
    });

    it('returns the whole seconds left, rounded up', async () => {
      cache.store.set(keyFor(subject), { count: 1, until: NOW_MS + 1_500 });

      await expect(unit.remaining(subject)).resolves.toBe(2);
    });

    it('returns 0 once the cooldown has expired', async () => {
      cache.store.set(keyFor(subject), { count: 1, until: NOW_MS - 1_000 });

      await expect(unit.remaining(subject)).resolves.toBe(0);
    });
  });

  describe('release', () => {
    it('deletes the state when the last attempt is given back', async () => {
      cache.store.set(keyFor(subject), { count: 1, until: NOW_MS + 1_000 });

      await unit.release(subject);

      expect(cache.del).toHaveBeenCalledWith(keyFor(subject));
      expect(cache.store.has(keyFor(subject))).toBe(false);
    });

    it('deletes the state when nothing was ever acquired', async () => {
      await unit.release(subject);

      expect(cache.del).toHaveBeenCalledWith(keyFor(subject));
    });

    it('decrements the count and clears the deadline when earlier attempts remain', async () => {
      cache.store.set(keyFor(subject), { count: 3, until: NOW_MS + 1_000 });

      await unit.release(subject);

      expect(cache.store.get(keyFor(subject))).toEqual({ count: 2, until: 0 });
      expect(cache.set).toHaveBeenCalledWith(keyFor(subject), { count: 2, until: 0 }, 60_000);
    });
  });

  describe('run', () => {
    it('returns the action result and keeps the cooldown', async () => {
      const action = vi.fn<() => Promise<string>>(async () => 'done');

      await expect(unit.run(subject, action)).resolves.toBe('done');
      expect(action).toHaveBeenCalledTimes(1);
      expect(cache.store.get(keyFor(subject))).toEqual({ count: 1, until: NOW_MS + 1_000 });
    });

    it('throws a CooldownException with the remaining seconds while cooling down', async () => {
      cache.store.set(keyFor(subject), { count: 1, until: NOW_MS + 5_000 });
      const action = vi.fn<() => Promise<string>>(async () => 'done');

      const error: unknown = await unit.run(subject, action).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(CooldownException);
      expect((error as CooldownException).retryAfter).toBe(5);
      expect(action).not.toHaveBeenCalled();
    });

    it('reports at least one second when the cooldown expires between acquire and remaining', async () => {
      cache.get
        .mockResolvedValueOnce({ count: 1, until: NOW_MS + 5_000 })
        .mockResolvedValueOnce({ count: 1, until: NOW_MS - 1_000 });

      const error: unknown = await unit
        .run(subject, async () => 'done')
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(CooldownException);
      expect((error as CooldownException).retryAfter).toBe(1);
    });

    it('gives the attempt back and rethrows when the action fails', async () => {
      const failure = new Error('send failed');
      const action = vi.fn<() => Promise<string>>(async (): Promise<string> => {
        throw failure;
      });

      await expect(unit.run(subject, action)).rejects.toBe(failure);

      expect(cache.del).toHaveBeenCalledWith(keyFor(subject));
      expect(cache.store.has(keyFor(subject))).toBe(false);
    });

    it('decrements instead of deleting when the action fails after earlier attempts', async () => {
      cache.store.set(keyFor(subject), { count: 2, until: NOW_MS - 1 });

      await expect(
        unit.run(subject, async () => {
          throw new Error('send failed');
        }),
      ).rejects.toThrow('send failed');

      expect(cache.store.get(keyFor(subject))).toEqual({ count: 2, until: 0 });
    });
  });
});
