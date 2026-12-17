import type { ICooldownService } from '@core/service/cooldown';
import type { VerificationTokenDto } from '@hireline/contracts/auth';
import type { Mocked } from '@suites/unit';

import { faker } from '@faker-js/faker';
import { userFactory } from '@hireline/generators/user';
import { EmailVerificationService } from '@nestjs/authentication';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { TestBed } from '@suites/unit';
import { beforeAll, describe, expect } from 'vitest';

import { AUTH_INJECT } from '../auth.enum';
import { EmailVerificationController } from './email-verification.controller';

describe('EmailVerificationController', () => {
  let unit: EmailVerificationController;
  let emailVerificationService: Mocked<EmailVerificationService>;
  let cooldownService: Mocked<ICooldownService>;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(EmailVerificationController).compile();

    unit = testBed.unit;
    emailVerificationService = testBed.unitRef.get(EmailVerificationService);
    cooldownService = testBed.unitRef.get<ICooldownService>(
      AUTH_INJECT.EMAIL_VERIFICATION_COOLDOWN_SERVICE,
    );

    // The auto-mocked `run` never invokes its action, so stub it to pass through like the real one.
    cooldownService.run.mockImplementation(async (_subject, action) => action());
  });

  describe('verify', () => {
    let body: VerificationTokenDto;

    beforeAll(() => {
      body = { token: faker.internet.jwt() };
    });

    it('should fail when verification service fails', async () => {
      emailVerificationService.verify.mockRejectedValue('verification error');

      await expect(unit.verify(body)).rejects.toThrow('verification error');
    });

    it('should throw bad request when verification returns nullish value', async () => {
      emailVerificationService.verify.mockResolvedValue(null);

      await expect(unit.verify(body)).rejects.toThrow(BadRequestException);
    });

    it('should return correct body when verification succeeds', async () => {
      const verified = {
        email: faker.internet.email(),
        userId: faker.string.uuid(),
      };

      emailVerificationService.verify.mockResolvedValue(verified);

      const response = await unit.verify(body);

      expect(response).toEqual({ email: verified.email, emailVerified: true });
      expect(emailVerificationService.verify).toHaveBeenCalledWith(body.token);
    });
  });

  describe('resend', () => {
    it('should fail if email is verified', async () => {
      const user = userFactory.build({ emailVerified: true });

      await expect(unit.resend(user)).rejects.toThrow(ConflictException);
    });

    it('should fail if resend service fails', async () => {
      const user = userFactory.build({ emailVerified: false });

      emailVerificationService.send.mockRejectedValue('send error');

      await expect(unit.resend(user)).rejects.toThrow('send error');
    });

    it('should successfully resend an email', async () => {
      const user = userFactory.build({ emailVerified: false });

      emailVerificationService.send.mockResolvedValue({ expiresAt: faker.date.future() });

      await expect(unit.resend(user)).resolves.not.toThrow();
      expect(emailVerificationService.send).toHaveBeenCalledWith(user);
    });
  });

  describe('getCooldown', () => {
    it('should return the seconds left before the next resend', async () => {
      const user = userFactory.build();

      cooldownService.remaining.mockResolvedValue(42);

      await expect(unit.getCooldown(user)).resolves.toEqual({ retryAfter: 42 });
      expect(cooldownService.remaining).toHaveBeenCalledWith(user.id);
    });
  });
});
