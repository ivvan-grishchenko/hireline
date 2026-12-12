import type { PasswordResetLink } from '@nestjs/authentication';
import type { Mailable } from '@nestjs/mail';

import { Injectable } from '@nestjs/common';

@Injectable()
export class PasswordResetMail implements Mailable<PasswordResetLink> {
  render({ url }: PasswordResetLink) {
    return {
      context: { url },
      subject: 'Reset your password',
      template: 'password-reset',
    };
  }
}
