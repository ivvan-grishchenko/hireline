import { hours, minutes } from '@nestjs/throttler';
import { createRedisCacheMock } from '@test/helpers/redis-cache.mock';
import { describe, expect, it } from 'vitest';

import { EmailVerificationCooldownService } from './email-verification.cooldown.service';

describe('EmailVerificationCooldownService', () => {
  it('applies the email verification resend policy', async () => {
    const { cache, eval: evalMock } = createRedisCacheMock();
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
