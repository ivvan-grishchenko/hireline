import type { User } from '@hireline/contracts/user';
import type { IUserRepository } from '@module/user/interface';
import type { JwtClaims } from '@nestjs/authentication';

import { USER_INJECT } from '@module/user/user.enum';
// oxlint-disable-next-line typescript/consistent-type-imports
import { AuthenticationRegistry, JwtBearerProvider } from '@nestjs/authentication';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<User> {
  constructor(
    @Inject(USER_INJECT.REPOSITORY)
    private readonly userRepository: IUserRepository,
    registry: AuthenticationRegistry,
  ) {
    // The key, issuer and audience come from the `accessToken` options.
    super({ realm: 'store' });

    // Second in the chain, after SessionAuthProvider (order 0).
    registry.registerProvider(this, { order: 1 });
  }

  // Called after the signature and claims checked out.
  // Returning null (the user was deleted) rejects the token.
  validate({ sub }: JwtClaims) {
    return sub ? this.userRepository.findFirst({ where: { id: sub } }) : null;
  }
}
