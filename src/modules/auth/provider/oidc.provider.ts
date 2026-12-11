import type { IUserRepository } from '@module/user/interface';
import type { OAuthTokens, OidcProfile, OidcResolveContext } from '@nestjs/authentication';

import { USER_INJECT } from '@module/user/user.enum';
// oxlint-disable-next-line typescript/consistent-type-imports
import { AuthenticationRegistry, OidcAccountResolver } from '@nestjs/authentication';
import { ConflictException, ForbiddenException, Inject, Injectable } from '@nestjs/common';

@Injectable()
export class OidcAuthProvider extends OidcAccountResolver {
  constructor(
    @Inject(USER_INJECT.REPOSITORY)
    private readonly userRepository: IUserRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('oidc', this);
  }

  override async resolveUser(
    profile: OidcProfile,
    _tokens: OAuthTokens,
    { linkTo }: OidcResolveContext,
  ) {
    const linked = await this.userRepository.findByIdentity(profile.provider, profile.subject);

    // "Connect Google" from the account page: link to the signed-in customer.
    if (linkTo) {
      if (linked && linked.id !== linkTo.id)
        throw new ConflictException('This Google account belongs to another customer');

      return this.userRepository.linkIdentity(linkTo.id, profile.provider, profile.subject);
    }

    // A returning Google account: sign in the user it is linked to.
    if (linked) return linked;

    // First visit. Trust only an address Google verified, or anyone could
    // claim any account.
    if (!profile.email || !profile.emailVerified) return null;

    const existing = await this.userRepository.findFirst({ where: { email: profile.email } });

    if (!existing) {
      const user = await this.userRepository.create({ email: profile.email, emailVerified: true });

      return this.userRepository.linkIdentity(user.id, profile.provider, profile.subject);
    }

    // Link by email only if the account's owner proved the address to us too.
    // Otherwise whoever signed up with it, with a password of their choosing,
    // would share the account with the customer.
    if (!existing.emailVerified)
      throw new ForbiddenException(
        'Sign in with your password, then connect Google from your account',
      );

    return this.userRepository.linkIdentity(existing.id, profile.provider, profile.subject);
  }
}
