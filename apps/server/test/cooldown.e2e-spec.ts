import type { CooldownState } from '@core/service/cooldown/cooldown.type';
import type { INestApplication } from '@nestjs/common';
import type { Cache } from 'cache-manager';
import type { App } from 'supertest/types';

import { CooldownService } from '@core/service/cooldown';
import { CooldownException } from '@exception/cooldown.exception';
import { faker } from '@faker-js/faker';
import { AUTH_INJECT } from '@module/auth/auth.enum';
// oxlint-disable-next-line typescript/consistent-type-imports
import { EmailVerificationCooldownService } from '@module/auth/service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTestApp } from './setup/app.setup';

const MINUTE_S = 60;
const keyFor = (name: string, subject: string) => `cooldown:${name}:${subject}`;

class LowercaseCooldownService extends CooldownService {
  protected readonly policy = {
    baseMs: 60_000,
    maxMs: 3_600_000,
    name: 'lowercase-test',
    resetMs: 86_400_000,
  };

  // oxlint-disable-next-line no-useless-constructor
  constructor(cache: Cache) {
    super(cache);
  }

  protected override normalizeSubject(subject: string): string {
    return subject.toLowerCase();
  }
}

describe('CooldownService against real Redis (e2e)', () => {
  let app: INestApplication<App>;
  let unit: EmailVerificationCooldownService;
  let cache: Cache;

  beforeAll(async () => {
    app = await createTestApp();
    unit = app.get<EmailVerificationCooldownService>(
      AUTH_INJECT.EMAIL_VERIFICATION_COOLDOWN_SERVICE,
      { strict: false },
    );
    cache = app.get<Cache>(CACHE_MANAGER, { strict: false });
  });

  afterAll(async () => {
    await app.close();
  });

  const stateOf = (name: string, subject: string) =>
    cache.get<CooldownState>(keyFor(name, subject));

  it('lets exactly one of several concurrent attempts acquire', async () => {
    const subject = faker.string.uuid();

    const results = await Promise.all(Array.from({ length: 5 }, () => unit.acquire(subject)));

    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await unit.remaining(subject)).toBeGreaterThan(MINUTE_S - 2);
  });

  it('starts a one-minute cooldown on the first attempt and refuses while it runs', async () => {
    const subject = faker.string.uuid();

    await expect(unit.acquire(subject)).resolves.toBe(true);
    await expect(unit.acquire(subject)).resolves.toBe(false);

    expect(await stateOf('email-verification-resend', subject)).toMatchObject({ count: 1 });
  });

  it('doubles the delay after the previous cooldown expires', async () => {
    const subject = faker.string.uuid();
    const key = keyFor('email-verification-resend', subject);

    await cache.set(key, { count: 1, until: Date.now() - 1 }, 86_400_000);
    await expect(unit.acquire(subject)).resolves.toBe(true);

    expect(await unit.remaining(subject)).toBeGreaterThan(2 * MINUTE_S - 2);
    expect(await stateOf('email-verification-resend', subject)).toMatchObject({ count: 2 });
  });

  it('caps the delay at one hour', async () => {
    const subject = faker.string.uuid();
    const key = keyFor('email-verification-resend', subject);

    await cache.set(key, { count: 10, until: Date.now() - 1 }, 86_400_000);
    await expect(unit.acquire(subject)).resolves.toBe(true);

    expect(await unit.remaining(subject)).toBeGreaterThan(3600 - 2);
    expect(await unit.remaining(subject)).toBeLessThanOrEqual(3600);
  });

  it('release gives the attempt back so the next one acquires', async () => {
    const subject = faker.string.uuid();

    await expect(unit.acquire(subject)).resolves.toBe(true);
    await unit.release(subject);
    await expect(unit.acquire(subject)).resolves.toBe(true);
  });

  it('release decrements the count when earlier attempts remain', async () => {
    const subject = faker.string.uuid();

    await cache.set(
      keyFor('email-verification-resend', subject),
      { count: 3, until: 0 },
      86_400_000,
    );
    await unit.release(subject);

    expect(await stateOf('email-verification-resend', subject)).toMatchObject({
      count: 2,
      until: 0,
    });
  });

  it('a stale release does not cancel a later attempt’s cooldown', async () => {
    const subject = faker.string.uuid();
    const key = keyFor('email-verification-resend', subject);

    await expect(unit.acquire(subject)).resolves.toBe(true);
    const stale = await stateOf('email-verification-resend', subject);

    // The first attempt’s action hangs past its cooldown; a second attempt legitimately acquires.
    await cache.set(key, { count: 1, until: Date.now() - 1 }, 86_400_000);
    await expect(unit.acquire(subject)).resolves.toBe(true);

    // The first attempt finally fails and gives its attempt back — bound to its own token.
    await unit.release(subject, stale?.until);
    await expect(unit.acquire(subject)).resolves.toBe(false);

    expect(await stateOf('email-verification-resend', subject)).toMatchObject({ count: 2 });
  });

  it('run throws a CooldownException with the seconds left while cooling down', async () => {
    const subject = faker.string.uuid();
    await unit.acquire(subject);

    const error: unknown = await unit
      .run(subject, async () => 'done')
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(CooldownException);
    expect((error as CooldownException).retryAfter).toBeGreaterThan(MINUTE_S - 2);
  });

  it('run gives the attempt back when the action fails', async () => {
    const subject = faker.string.uuid();

    await expect(
      unit.run(subject, async () => {
        throw new Error('send failed');
      }),
    ).rejects.toThrow('send failed');

    await expect(unit.acquire(subject)).resolves.toBe(true);
  });

  it('normalizes the subject in the cache key when a subclass overrides the hook', async () => {
    const service = new LowercaseCooldownService(cache);
    const subject = `${faker.string.alphanumeric(12)}@EXAMPLE.com`;

    await expect(service.acquire(subject)).resolves.toBe(true);

    expect(await cache.get(`cooldown:lowercase-test:${subject.toLowerCase()}`)).toMatchObject({
      count: 1,
    });
  });
});
