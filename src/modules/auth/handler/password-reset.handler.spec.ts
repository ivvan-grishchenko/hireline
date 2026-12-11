import type { IUserRepository } from '@module/user/interface';
import type { PasswordResetLink } from '@nestjs/authentication';
import type { MailSendResult } from '@nestjs/mail';
import type { Mocked } from '@suites/unit';

import { faker } from '@faker-js/faker';
import { users } from '@hireline/database/schema';
import { userFactory } from '@hireline/generators/user';
import { USER_INJECT } from '@module/user/user.enum';
import { Mailer } from '@nestjs/mail';
import { TestBed } from '@suites/unit';
import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import { PasswordResetMail } from '../mail';
import { PasswordResetMailer } from './password-reset.handler';

describe('passwordResetMailer', () => {
  let unit: PasswordResetMailer;
  let userRepository: Mocked<IUserRepository>;
  let mailer: Mocked<Mailer>;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(PasswordResetMailer).compile();

    unit = testBed.unit;
    userRepository = testBed.unitRef.get<IUserRepository>(USER_INJECT.REPOSITORY);
    mailer = testBed.unitRef.get(Mailer);
  });

  describe('findUser', () => {
    let email: string;

    beforeEach(() => {
      email = faker.internet.email();
    });

    it('should fail when repository fails to find', async () => {
      userRepository.findFirst.mockRejectedValue('find error');

      await expect(unit.findUser(email)).rejects.toThrow('find error');
    });

    it('should return null when repository returns null', async () => {
      userRepository.findFirst.mockResolvedValue(null);

      const result = await unit.findUser(email);

      expect(result).toBeNull();
    });

    it('should return part of the user when repository finds it', async () => {
      const user = userFactory.build();

      userRepository.findFirst.mockResolvedValue(user);

      const result = await unit.findUser(email);

      expect(result).toEqual({ email: user.email, id: user.id, passwordHash: user.passwordHash });
      expect(userRepository.findFirst).toHaveBeenCalledWith({ where: { email } });
    });
  });

  describe('send', () => {
    let link: PasswordResetLink;

    beforeEach(() => {
      link = {
        email: faker.internet.email(),
        expiresAt: faker.date.future(),
        url: faker.internet.url(),
        userId: faker.string.uuid(),
      };
    });

    it('should fail when service fails', async () => {
      mailer.send.mockRejectedValue('send error');

      await expect(unit.send(link)).rejects.toThrow('send error');
    });

    it('should successfully when service succeeds', async () => {
      mailer.send.mockResolvedValue({} as MailSendResult);

      await expect(unit.send(link)).resolves.not.toThrow();
      expect(mailer.send).toHaveBeenCalledWith(PasswordResetMail, { data: link, to: link.email });
    });
  });

  describe('updatePassword', () => {
    let userId: string;
    let passwordHash: string;

    beforeEach(() => {
      userId = faker.string.uuid();
      passwordHash = faker.string.alphanumeric();
    });

    it('should fail when repository fails', async () => {
      userRepository.update.mockRejectedValue('update error');

      await expect(unit.updatePassword(userId, passwordHash)).rejects.toThrow('update error');
    });

    it('should successfully complete when repository succeeds', async () => {
      userRepository.update.mockResolvedValue([]);

      await expect(unit.updatePassword(userId, passwordHash)).resolves.not.toThrow();
      expect(userRepository.update).toHaveBeenCalledWith(eq(users.id, userId), { passwordHash });
    });
  });
});
