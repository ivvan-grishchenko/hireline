import type { IUserRepository } from '@module/user/interface';
import type { MagicLink } from '@nestjs/authentication';
import type { MailSendResult } from '@nestjs/mail';
import type { Mocked } from '@suites/unit';

import { faker } from '@faker-js/faker';
import { userFactory } from '@hireline/generators/user';
import { USER_INJECT } from '@module/user/user.enum';
import { ForbiddenException } from '@nestjs/common';
import { Mailer } from '@nestjs/mail';
import { TestBed } from '@suites/unit';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import { MagicLinkMail } from '../mail';
import { MagicLinkMailer } from './magic-link.handler';

describe('magicLinkMailer', () => {
  let unit: MagicLinkMailer;
  let userRepository: Mocked<IUserRepository>;
  let mailer: Mocked<Mailer>;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(MagicLinkMailer).compile();

    unit = testBed.unit;
    userRepository = testBed.unitRef.get<IUserRepository>(USER_INJECT.REPOSITORY);
    mailer = testBed.unitRef.get(Mailer);
  });

  describe('send', () => {
    let link: MagicLink;

    beforeEach(() => {
      link = {
        email: faker.internet.email(),
        expiresAt: faker.date.future(),
        url: faker.internet.url(),
      };
    });

    it('should fail when service fails', async () => {
      mailer.send.mockRejectedValue('send error');

      await expect(unit.send(link)).rejects.toThrow('send error');
    });

    it('should succeed when service succeeds', async () => {
      mailer.send.mockResolvedValue({} as MailSendResult);

      await expect(unit.send(link)).resolves.not.toThrow();
      expect(mailer.send).toHaveBeenCalledWith(MagicLinkMail, { data: link, to: link.email });
    });
  });

  describe('resolveUser', () => {
    let email: string;

    beforeEach(() => {
      email = faker.internet.email();
    });

    it('should fail when user repository fails', async () => {
      userRepository.findFirst.mockRejectedValue('find error');

      await expect(unit.resolveUser(email)).rejects.toThrow('find error');
    });

    it('should fail when find returns null and creation fails', async () => {
      userRepository.findFirst.mockResolvedValue(null);
      userRepository.create.mockRejectedValue('creation error');

      await expect(unit.resolveUser(email)).rejects.toThrow('creation error');
    });

    it('should return newly created user when find returns null and creation succeeds', async () => {
      const user = userFactory.build({ email, emailVerified: true });

      userRepository.findFirst.mockResolvedValue(null);
      userRepository.create.mockResolvedValue(user);

      const result = await unit.resolveUser(email);

      expect(result).toEqual(user);
      expect(userRepository.findFirst).toHaveBeenCalledWith({ where: { email } });
      expect(userRepository.create).toHaveBeenCalledWith({ email, emailVerified: true });
    });

    it('should throw forbidden when find returns unverified user', async () => {
      const user = userFactory.build({ emailVerified: false });

      userRepository.findFirst.mockResolvedValue(user);

      await expect(unit.resolveUser(email)).rejects.toThrow(ForbiddenException);
    });

    it('should return found verified user', async () => {
      const user = userFactory.build({ emailVerified: true });

      userRepository.findFirst.mockResolvedValue(user);

      const result = await unit.resolveUser(email);

      expect(result).toEqual(user);
    });
  });
});
