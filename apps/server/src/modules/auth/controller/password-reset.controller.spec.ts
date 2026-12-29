import type { ICooldownService } from '@core/service/cooldown';
import type { EmailDto, ResetPasswordDto } from '@hireline/contracts/auth';
import type { PasswordResetResult } from '@nestjs/authentication';
import type { Mocked } from '@suites/unit';

import { CooldownException } from '@exception/cooldown.exception';
import { faker } from '@faker-js/faker';
import { AUTH_INJECT } from '@module/auth/auth.enum';
import { PasswordResetService } from '@nestjs/authentication';
import { BadRequestException } from '@nestjs/common';
import { TestBed } from '@suites/unit';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import { PasswordResetController } from './password-reset.controller';

describe('passwordResetController', () => {
  let unit: PasswordResetController;
  let passwordResetService: Mocked<PasswordResetService>;
  let cooldownService: Mocked<ICooldownService>;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(PasswordResetController).compile();

    unit = testBed.unit;
    passwordResetService = testBed.unitRef.get(PasswordResetService);
    cooldownService = testBed.unitRef.get<ICooldownService>(
      AUTH_INJECT.PASSWORD_RESET_COOLDOWN_SERVICE,
    );

    // The auto-mocked `run` never invokes its action, so stub it to pass through like the real one.
    cooldownService.run.mockImplementation(async (_subject, action) => action());
  });

  describe('forgot', () => {
    let body: EmailDto;

    beforeAll(() => {
      body = { email: faker.internet.email() };
    });

    it('should fail when service fails', async () => {
      passwordResetService.request.mockThrow('request error');

      await expect(unit.forgot(body)).rejects.toThrow('request error');
    });

    it('should succeed and not throw errors', async () => {
      passwordResetService.request.mockReturnValue();

      await expect(unit.forgot(body)).resolves.toBeUndefined();
      expect(cooldownService.run).toHaveBeenCalledWith(body.email, expect.any(Function));
      expect(passwordResetService.request).toHaveBeenCalledWith(body.email);
    });

    it('should not request a reset when the cooldown refuses', async () => {
      passwordResetService.request.mockClear();
      cooldownService.run.mockRejectedValueOnce(new CooldownException(60));

      await expect(unit.forgot(body)).rejects.toThrow(CooldownException);
      expect(passwordResetService.request).not.toHaveBeenCalled();
    });
  });

  describe('reset', () => {
    let body: ResetPasswordDto;

    beforeAll(() => {
      body = { password: faker.internet.password(), token: faker.internet.jwt() };
    });

    it('should fail when service fails', async () => {
      passwordResetService.reset.mockRejectedValue('reset error');

      await expect(unit.reset(body)).rejects.toThrow('reset error');
    });

    it('should throw bad request when service returns null', async () => {
      passwordResetService.reset.mockResolvedValue(null);

      await expect(unit.reset(body)).rejects.toThrow(BadRequestException);
    });

    it('should return correct response when service succeeds', async () => {
      const resetResult = {
        signedIn: { session: { mfa: 'verified' } },
        userId: faker.string.uuid(),
      } as PasswordResetResult;

      passwordResetService.reset.mockResolvedValue(resetResult);

      const result = await unit.reset(body);

      expect(result).toEqual({ mfaRequired: false });
      expect(passwordResetService.reset).toHaveBeenCalledWith(body.token, body.password, {
        signIn: true,
      });
    });
  });

  describe('getCooldown', () => {
    let body: EmailDto;

    beforeEach(() => {
      body = { email: faker.internet.email() };
    });

    it('should fail when cooldown service fails', async () => {
      cooldownService.remaining.mockRejectedValue('remaining error');

      await expect(unit.getCooldown(body)).rejects.toThrow('remaining error');
    });

    it('should return correct response', async () => {
      cooldownService.remaining.mockResolvedValue(42);

      const response = await unit.getCooldown(body);

      expect(response).toEqual({ retryAfter: 42 });
      expect(cooldownService.remaining).toHaveBeenCalledWith(body.email);
    });
  });
});
