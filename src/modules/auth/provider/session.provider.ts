import type { User } from '@hireline/contracts/user';
import type { IUserRepository } from '@module/user/interface';
import type { SessionRecord } from '@nestjs/authentication';

import { USER_INJECT } from '@module/user/user.enum';
// oxlint-disable-next-line typescript/consistent-type-imports
import { AuthenticationRegistry, SessionCookieProvider } from '@nestjs/authentication';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class SessionAuthProvider extends SessionCookieProvider<User> {
  constructor(
    @Inject(USER_INJECT.REPOSITORY)
    private readonly userRepository: IUserRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    // Adds this provider to the chain the guard runs for every request.
    registry.registerProvider(this);
  }

  protected override validate(session: SessionRecord) {
    return this.userRepository.findFirst({ where: { id: session.userId } });
  }
}
