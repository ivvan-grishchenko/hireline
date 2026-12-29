import type { CooldownPolicy } from '@core/service/cooldown';
import type { Cache } from 'cache-manager';

import { CooldownService } from '@core/service/cooldown';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { hours, minutes } from '@nestjs/throttler';
import { IpUtil } from '@util/ip.util';

@Injectable()
export class ResetPasswordCooldownService extends CooldownService {
  protected readonly policy: CooldownPolicy = {
    baseMs: minutes(1),
    maxMs: hours(1),
    name: 'reset-password-resend',
    resetMs: hours(24),
  };

  constructor(@Inject(CACHE_MANAGER) cache: Cache) {
    super(cache);
  }

  // The subject is the address typed into the unauthenticated form, so the
  // caller chooses its spelling: canonicalize it exactly like the throttler
  // tracker does, or case/Unicode variants of one address would each get a
  // fresh cooldown key.
  protected override normalizeSubject(subject: string): string {
    return IpUtil.accountEmailTracker({ body: { email: subject } });
  }
}
