import type { PasswordResetLink } from '@nestjs/authentication';

import { faker } from '@faker-js/faker';
import { TestBed } from '@suites/unit';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import { PasswordResetMail } from './password-reset.mail';

describe('passwordResetMail', () => {
  let unit: PasswordResetMail;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(PasswordResetMail).compile();

    unit = testBed.unit;
  });

  describe('render', () => {
    let link: PasswordResetLink;

    beforeEach(() => {
      link = { url: faker.internet.url() } as PasswordResetLink;
    });

    it('should render correct mail', () => {
      const response = unit.render(link);

      expect(response).toEqual({
        context: { url: link.url },
        subject: 'Reset your password',
        template: 'password-reset',
      });
    });
  });
});
