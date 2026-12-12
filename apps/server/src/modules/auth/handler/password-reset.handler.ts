import type { IUserRepository } from '@module/user/interface';
import type { PasswordResetLink } from '@nestjs/authentication';

import { users } from '@hireline/database/schema';
import { USER_INJECT } from '@module/user/user.enum';
// oxlint-disable-next-line typescript/consistent-type-imports
import { AuthenticationRegistry, PasswordResetHandler } from '@nestjs/authentication';
import { Inject, Injectable } from '@nestjs/common';
// oxlint-disable-next-line typescript/consistent-type-imports
import { Mailer } from '@nestjs/mail';
import { eq } from 'drizzle-orm';

import { PasswordResetMail } from '../mail';

@Injectable()
export class PasswordResetMailer extends PasswordResetHandler {
  constructor(
    @Inject(USER_INJECT.REPOSITORY)
    private readonly usersRepository: IUserRepository,
    private readonly mailer: Mailer,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('passwordReset', this);
  }

  // The link goes to the address the account has stored, and works only while
  // the account keeps that address and this hash: any change invalidates it.
  async findUser(email: string) {
    const found = await this.usersRepository.findFirst({ where: { email } });
    return found ? { email: found.email, id: found.id, passwordHash: found.passwordHash } : null;
  }

  async send(link: PasswordResetLink) {
    await this.mailer.send(PasswordResetMail, { data: link, to: link.email });
  }

  async updatePassword(userId: string, passwordHash: string) {
    await this.usersRepository.update(eq(users.id, userId), { passwordHash });
  }
}
