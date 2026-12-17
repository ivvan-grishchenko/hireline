import type { CooldownPolicy } from '@core/service/cooldown';

import { CooldownService } from '@core/service/cooldown';
import { Injectable } from '@nestjs/common';
import { hours, minutes } from '@nestjs/throttler';

@Injectable()
export class EmailVerificationCooldownService extends CooldownService {
  protected readonly policy: CooldownPolicy = {
    baseMs: minutes(1),
    maxMs: hours(1),
    name: 'email-verification-resend',
    resetMs: hours(24),
  };
}
