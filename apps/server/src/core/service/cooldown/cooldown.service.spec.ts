import type { Cache } from 'cache-manager';
import type { Mock } from 'vitest';

import { CooldownException } from '@exception/cooldown.exception';
import KeyvRedis from '@keyv/redis';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CooldownPolicy } from './cooldown.type';

import { ACQUIRE_SCRIPT, RELEASE_SCRIPT } from './cooldown.constant';
import { CooldownService } from './cooldown.service';

const NOW = new Date('2026-11-02T18:30:00.000Z');
const NOW_MS = NOW.getTime();

const POLICY: CooldownPolicy = {
  baseMs: 1_000,
  maxMs: 10_000,
  name: 'test',
  resetMs: 60_000,
};

type EvalFn = (script: string, options: { arguments: string[]; keys: string[] }) => unknown;
type EvalMock = Mock<EvalFn>;

interface Harness {
  cache: { get: Mock<(key: string) => Promise<unknown>> } & Record<string, unknown>;
  client: { eval: EvalMock };
  createKeyPrefix: Mock<(key: string, namespace?: string) => string>;
}

const createHarness = (namespace?: string): Harness => {
  const client = { eval: vi.fn<EvalFn>(() => 1) as EvalMock };
  const createKeyPrefix = vi.fn<(key: string, ns?: string) => string>((key, ns) =>
    ns ? `${ns}::${key}` : key,
  );
  const store = Object.create(KeyvRedis.prototype) as KeyvRedis<unknown>;

  Object.defineProperty(store, 'namespace', { value: namespace });
  Object.defineProperty(store, 'createKeyPrefix', { value: createKeyPrefix });
  Object.defineProperty(store, 'getClient', { value: async () => client });

  const cache = {
    get: vi.fn<(key: string) => Promise<unknown>>(async () => undefined),
    stores: [{ store }],
  } as unknown as Harness['cache'];

  return { cache, client, createKeyPrefix };
};

class StubCooldownService extends CooldownService {
  protected readonly policy: CooldownPolicy;

  constructor(cache: Cache, policy: CooldownPolicy = POLICY) {
    super(cache);
    this.policy = policy;
  }
}

class LowercaseCooldownService extends StubCooldownService {
  protected override normalizeSubject(subject: string): string {
    return subject.toLowerCase();
  }
}

describe('CooldownService', () => {
  let harness: Harness;
  let unit: StubCooldownService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);

    harness = createHarness();
    unit = new StubCooldownService(harness.cache as unknown as Cache);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('refuses a cache that is not backed by Redis', () => {
    const cache = { stores: [] } as unknown as Cache;

    expect(() => new StubCooldownService(cache)).toThrow(
      'CooldownService requires a Redis-backed cache store',
    );
  });

  describe('acquire', () => {
    it('runs the acquire script with the policy and the prefixed key', async () => {
      await expect(unit.acquire('subject')).resolves.toBe(true);

      expect(harness.client.eval).toHaveBeenCalledWith(ACQUIRE_SCRIPT, {
        arguments: [String(NOW_MS), '1000', '10000', '2', '60000'],
        keys: ['cooldown:test:subject'],
      });
    });

    it('returns false when the script refuses', async () => {
      harness.client.eval.mockReturnValueOnce(0);

      await expect(unit.acquire('subject')).resolves.toBe(false);
    });

    it('passes a custom factor from the policy', async () => {
      const service = new StubCooldownService(harness.cache as unknown as Cache, {
        ...POLICY,
        factor: 3,
      });

      await service.acquire('subject');

      expect(harness.client.eval.mock.calls[0]?.[1].arguments).toContain('3');
    });

    it('normalizes the subject through the subclass hook', async () => {
      const service = new LowercaseCooldownService(harness.cache as unknown as Cache, POLICY);

      await service.acquire('USER@EXAMPLE.COM');

      expect(harness.client.eval.mock.calls[0]?.[1].keys).toEqual([
        'cooldown:test:user@example.com',
      ]);
    });

    it('applies the Keyv namespace to the key', async () => {
      const namespaced = createHarness('app');
      const service = new StubCooldownService(namespaced.cache as unknown as Cache);

      await service.acquire('subject');

      expect(namespaced.createKeyPrefix).toHaveBeenCalledWith('cooldown:test:subject', 'app');
      expect(namespaced.client.eval.mock.calls[0]?.[1].keys).toEqual([
        'app::cooldown:test:subject',
      ]);
    });
  });

  describe('release', () => {
    it('runs the release script with the current time and the reset window', async () => {
      await unit.release('subject');

      expect(harness.client.eval).toHaveBeenCalledWith(RELEASE_SCRIPT, {
        arguments: [String(NOW_MS), '60000', '0'],
        keys: ['cooldown:test:subject'],
      });
    });

    it('passes the acquired until token so a stale release no-ops in the script', async () => {
      await unit.release('subject', NOW_MS + 60_000);

      expect(harness.client.eval).toHaveBeenCalledWith(RELEASE_SCRIPT, {
        arguments: [String(NOW_MS), '60000', String(NOW_MS + 60_000)],
        keys: ['cooldown:test:subject'],
      });
    });
  });

  describe('remaining', () => {
    it('returns 0 when nothing is stored', async () => {
      await expect(unit.remaining('subject')).resolves.toBe(0);
    });

    it('returns the whole seconds left, rounded up', async () => {
      harness.cache.get.mockResolvedValueOnce({ count: 1, until: NOW_MS + 1_500 });

      await expect(unit.remaining('subject')).resolves.toBe(2);
      expect(harness.cache.get).toHaveBeenCalledWith('cooldown:test:subject');
    });

    it('returns 0 once the cooldown has expired', async () => {
      harness.cache.get.mockResolvedValueOnce({ count: 1, until: NOW_MS - 1_000 });

      await expect(unit.remaining('subject')).resolves.toBe(0);
    });
  });

  describe('run', () => {
    it('returns the action result when the attempt is acquired', async () => {
      const action = vi.fn<() => Promise<string>>(async () => 'done');

      await expect(unit.run('subject', action)).resolves.toBe('done');
      expect(action).toHaveBeenCalledTimes(1);
      expect(harness.client.eval).toHaveBeenCalledTimes(1);
    });

    it('throws a CooldownException with the seconds left when refused', async () => {
      harness.client.eval.mockReturnValueOnce(0);
      harness.cache.get.mockResolvedValueOnce({ count: 1, until: NOW_MS + 5_000 });
      const action = vi.fn<() => Promise<string>>(async () => 'done');

      const error: unknown = await unit.run('subject', action).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(CooldownException);
      expect((error as CooldownException).retryAfter).toBe(5);
      expect(action).not.toHaveBeenCalled();
    });

    it('reports at least one second when the cooldown expires between the two reads', async () => {
      harness.client.eval.mockReturnValueOnce(0);
      harness.cache.get.mockResolvedValueOnce({ count: 1, until: NOW_MS - 1_000 });

      const error: unknown = await unit
        .run('subject', async () => 'done')
        .catch((caught: unknown) => caught);

      expect((error as CooldownException).retryAfter).toBe(1);
    });

    it('gives the attempt back and rethrows when the action fails', async () => {
      const failure = new Error('send failed');

      await expect(
        unit.run('subject', async (): Promise<string> => {
          throw failure;
        }),
      ).rejects.toBe(failure);

      expect(harness.client.eval).toHaveBeenLastCalledWith(RELEASE_SCRIPT, {
        arguments: [String(NOW_MS), '60000', '1'],
        keys: ['cooldown:test:subject'],
      });
    });

    it('rethrows the action error even when releasing the attempt fails', async () => {
      const failure = new Error('send failed');
      const releaseFailure = new Error('redis gone');

      harness.client.eval.mockReturnValueOnce(1).mockRejectedValueOnce(releaseFailure);

      await expect(
        unit.run('subject', async (): Promise<string> => {
          throw failure;
        }),
      ).rejects.toBe(failure);
    });
  });
});
