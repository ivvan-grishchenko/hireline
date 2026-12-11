import type { IUserRepository } from '@module/user/interface';
import type { MagicLink } from '@nestjs/authentication';

import { USER_INJECT } from '@module/user/user.enum';
// oxlint-disable-next-line typescript/consistent-type-imports
import { AuthenticationRegistry, MagicLinkHandler } from '@nestjs/authentication';
import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
// oxlint-disable-next-line typescript/consistent-type-imports
import { Mailer } from '@nestjs/mail';

import { MagicLinkMail } from '../mail';

@Injectable()
export class MagicLinkMailer extends MagicLinkHandler {
  constructor(
    @Inject(USER_INJECT.REPOSITORY)
    private readonly userRepository: IUserRepository,
    private readonly mailer: Mailer,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('magicLink', this);
  }

  async send(link: MagicLink) {
    await this.mailer.send(MagicLinkMail, { data: link, to: link.email });
  }

  // Runs when the link is used, which proves the address. The account returned
  // carries its stored `email`, and signs in only if the link went to that address.
  async resolveUser(email: string) {
    const user = await this.userRepository.findFirst({ where: { email } });

    // Passwordless sign-up. Return null instead to refuse unknown addresses.
    if (!user) return this.userRepository.create({ email, emailVerified: true });

    // A password account whose address nobody confirmed: whoever chose that
    // password may not own the address. Resetting the password proves both.
    if (!user.emailVerified)
      throw new ForbiddenException('Sign in with your password, or reset it');

    return user;
  }
}
