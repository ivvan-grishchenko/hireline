import type { CooldownPolicy } from '@core/service/cooldown';
import type { Cache } from 'cache-manager';

import { CooldownService } from '@core/service/cooldown';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { hours, minutes } from '@nestjs/throttler';

@Injectable()
export class EmailVerificationCooldownService extends CooldownService {
  protected readonly policy: CooldownPolicy = {
    baseMs: minutes(1),
    maxMs: hours(1),
    name: 'email-verification-resend',
    resetMs: hours(24),
  };

  constructor(@Inject(CACHE_MANAGER) cache: Cache) {
    super(cache);
  }
}
