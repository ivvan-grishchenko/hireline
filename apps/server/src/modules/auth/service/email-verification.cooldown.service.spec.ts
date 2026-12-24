import type { Cache } from 'cache-manager';

import KeyvRedis from '@keyv/redis';
import { hours, minutes } from '@nestjs/throttler';
import { describe, expect, it, vi } from 'vitest';

import { EmailVerificationCooldownService } from './email-verification.cooldown.service';

const createCache = () => {
  const evalMock = vi.fn<
    (script: string, options: { arguments: string[]; keys: string[] }) => unknown
  >(() => 1);
  const store = Object.create(KeyvRedis.prototype) as KeyvRedis<unknown>;

  Object.defineProperty(store, 'namespace', { value: undefined });
  Object.defineProperty(store, 'createKeyPrefix', { value: (key: string) => key });
  Object.defineProperty(store, 'getClient', { value: async () => ({ eval: evalMock }) });

  return { cache: { stores: [{ store }] } as unknown as Cache, eval: evalMock };
};

describe('EmailVerificationCooldownService', () => {
  it('applies the email verification resend policy', async () => {
    const { cache, eval: evalMock } = createCache();
    const unit = new EmailVerificationCooldownService(cache);

    await expect(unit.acquire('user-1')).resolves.toBe(true);

    expect(evalMock.mock.calls[0]?.[1]).toEqual({
      arguments: expect.arrayContaining([
        String(minutes(1)),
        String(hours(1)),
        '2',
        String(hours(24)),
      ]),
      keys: ['cooldown:email-verification-resend:user-1'],
    });
  });
});
