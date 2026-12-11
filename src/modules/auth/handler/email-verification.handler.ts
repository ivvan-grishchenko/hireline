import type { IUserRepository } from '@module/user/interface';
import type { EmailVerificationLink } from '@nestjs/authentication';

import { USER_INJECT } from '@module/user/user.enum';
// oxlint-disable-next-line typescript/consistent-type-imports
import { AuthenticationRegistry, EmailVerificationHandler } from '@nestjs/authentication';
import { Inject, Injectable } from '@nestjs/common';
// oxlint-disable-next-line typescript/consistent-type-imports
import { Mailer } from '@nestjs/mail';

import { VerifyEmailMail } from '../mail';

@Injectable()
export class EmailVerificationMailer extends EmailVerificationHandler {
  constructor(
    @Inject(USER_INJECT.REPOSITORY)
    private readonly userRepository: IUserRepository,
    private readonly mailer: Mailer,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('emailVerification', this);
  }

  async send(link: EmailVerificationLink) {
    await this.mailer.send(VerifyEmailMail, { data: link, to: link.email });
  }

  markVerified(userId: string, email: string) {
    return this.userRepository.markEmailVerified(userId, email);
  }
}
