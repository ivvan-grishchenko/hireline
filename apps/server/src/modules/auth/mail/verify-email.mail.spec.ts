import type { EmailVerificationLink } from '@nestjs/authentication';

import { faker } from '@faker-js/faker';
import { TestBed } from '@suites/unit';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import { VerifyEmailMail } from './verify-email.mail';

describe('verifyEmailMail', () => {
  let unit: VerifyEmailMail;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(VerifyEmailMail).compile();

    unit = testBed.unit;
  });

  describe('render', () => {
    let link: EmailVerificationLink;

    beforeEach(() => {
      link = { url: faker.internet.url() } as EmailVerificationLink;
    });

    it('should render correct mail', () => {
      const response = unit.render(link);

      expect(response).toEqual({
        context: { url: link.url },
        subject: 'Confirm your email address',
        template: 'verify-email',
      });
    });
  });
});
