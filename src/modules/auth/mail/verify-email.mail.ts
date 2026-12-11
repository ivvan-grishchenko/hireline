import type { EmailVerificationLink } from '@nestjs/authentication';
import type { Mailable } from '@nestjs/mail';

import { Injectable } from '@nestjs/common';

@Injectable()
export class VerifyEmailMail implements Mailable<EmailVerificationLink> {
  render({ url }: EmailVerificationLink) {
    return {
      context: { url },
      subject: 'Confirm your email address',
      template: 'verify-email',
    };
  }
}
