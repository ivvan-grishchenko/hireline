import { hours, minutes } from '@nestjs/throttler';
import { createRedisCacheMock } from '@test/helpers/redis-cache.mock';
import { describe, expect } from 'vitest';

import { ResetPasswordCooldownService } from './reset-password.cooldown.service';

describe('ResetPasswordCooldownService', () => {
  it('applies the reset password resend policy', async () => {
    const { cache, eval: evalMock } = createRedisCacheMock();
    const unit = new ResetPasswordCooldownService(cache);

    await expect(unit.acquire('user-1')).resolves.toBe(true);

    expect(evalMock.mock.calls[0]?.[1]).toEqual({
      arguments: expect.arrayContaining([
        String(minutes(1)),
        String(hours(1)),
        '2',
        String(hours(24)),
      ]),
      keys: ['cooldown:reset-password-resend:user-1'],
    });
  });

  it('canonicalizes case, whitespace and Unicode variants into the key', async () => {
    const { cache, eval: evalMock } = createRedisCacheMock();
    const unit = new ResetPasswordCooldownService(cache);

    // Case/whitespace variants of one address share its key.
    await unit.acquire('  Jane@Example.COM ');
    await unit.acquire('jane@example.com');
    // Decomposed (NFD) and composed spellings of one accented address share
    // its key too.
    await unit.acquire('JÁNE@EXAMPLE.COM');
    await unit.acquire('jáne@example.com');

    const keys = evalMock.mock.calls.map((call) => call[1].keys[0]);

    expect(keys).toEqual([
      'cooldown:reset-password-resend:jane@example.com',
      'cooldown:reset-password-resend:jane@example.com',
      'cooldown:reset-password-resend:jáne@example.com',
      'cooldown:reset-password-resend:jáne@example.com',
    ]);
  });
});
