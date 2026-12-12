import type { MagicLink } from '@nestjs/authentication';
import type { Mailable } from '@nestjs/mail';

import { Injectable } from '@nestjs/common';

@Injectable()
export class MagicLinkMail implements Mailable<MagicLink> {
  render({ url }: MagicLink) {
    return { context: { url }, subject: 'Your sign-in link', template: 'magic-link' };
  }
}
