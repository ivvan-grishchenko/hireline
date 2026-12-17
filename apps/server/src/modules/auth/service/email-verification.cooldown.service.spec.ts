import type { CooldownState } from '@core/service/cooldown';

import { faker } from '@faker-js/faker';
import { hours, minutes } from '@nestjs/throttler';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EmailVerificationCooldownService } from './email-verification.cooldown.service';

const NOW = new Date('2026-11-02T18:30:00.000Z');
const NOW_MS = NOW.getTime();

const createCache = () => {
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

describe('EmailVerificationCooldownService', () => {
  let cache: ReturnType<typeof createCache>;
  let unit: EmailVerificationCooldownService;
  let subject: string;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);

    cache = createCache();
    unit = new EmailVerificationCooldownService();
    Object.defineProperty(unit, 'cache', { configurable: true, value: cache, writable: true });
    subject = faker.string.uuid();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('should apply the email verification resend policy', async () => {
    await expect(unit.acquire(subject)).resolves.toBe(true);

    const key = `cooldown:email-verification-resend:${subject}`;

    expect(cache.store.get(key)).toEqual({ count: 1, until: NOW_MS + minutes(1) });
    expect(cache.set).toHaveBeenCalledWith(
      key,
      { count: 1, until: NOW_MS + minutes(1) },
      hours(24),
    );
  });
});
