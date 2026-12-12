import type { IUserRepository } from '@module/user/interface';
import type { EmailVerificationLink } from '@nestjs/authentication';
import type { MailSendResult } from '@nestjs/mail';
import type { Mocked } from '@suites/unit';

import { faker } from '@faker-js/faker';
import { USER_INJECT } from '@module/user/user.enum';
import { Mailer } from '@nestjs/mail';
import { TestBed } from '@suites/unit';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import { VerifyEmailMail } from '../mail';
import { EmailVerificationMailer } from './email-verification.handler';

describe('emailVerificationMailer', () => {
  let unit: EmailVerificationMailer;
  let userRepository: Mocked<IUserRepository>;
  let mailer: Mocked<Mailer>;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(EmailVerificationMailer).compile();

    unit = testBed.unit;
    userRepository = testBed.unitRef.get<IUserRepository>(USER_INJECT.REPOSITORY);
    mailer = testBed.unitRef.get(Mailer);
  });

  describe('send', () => {
    let link: EmailVerificationLink;

    beforeEach(() => {
      link = {
        email: faker.internet.email(),
        expiresAt: faker.date.future(),
        url: faker.internet.url(),
        userId: faker.string.uuid(),
      };
    });

    it('should fail when mailer fails', async () => {
      mailer.send.mockRejectedValue('send error');

      await expect(unit.send(link)).rejects.toThrow('send error');
    });

    it('should successfully execute when service succeeds', async () => {
      mailer.send.mockResolvedValue({} as MailSendResult);

      await expect(unit.send(link)).resolves.not.toThrow();
      expect(mailer.send).toHaveBeenCalledWith(VerifyEmailMail, { data: link, to: link.email });
    });
  });

  describe('markVerified', () => {
    let userId: string;
    let email: string;

    beforeEach(() => {
      userId = faker.string.uuid();
      email = faker.internet.email();
    });

    it('should fail when service fails', async () => {
      userRepository.markEmailVerified.mockRejectedValue('mark error');

      await expect(unit.markVerified(userId, email)).rejects.toThrow('mark error');
    });

    it('should return correct response when service succeeds', async () => {
      userRepository.markEmailVerified.mockResolvedValue(true);

      const response = await unit.markVerified(userId, email);
      expect(response).toBeTruthy();
      expect(userRepository.markEmailVerified).toHaveBeenCalledWith(userId, email);
    });
  });
});
