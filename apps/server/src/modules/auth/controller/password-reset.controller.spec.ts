import type { PasswordResetResult } from '@nestjs/authentication';
import type { Mocked } from '@suites/unit';

import { faker } from '@faker-js/faker';
import { PasswordResetService } from '@nestjs/authentication';
import { BadRequestException } from '@nestjs/common';
import { TestBed } from '@suites/unit';
import { beforeAll, describe, expect } from 'vitest';

import type { EmailDto, ResetPasswordDto } from '../dto';

import { PasswordResetController } from './password-reset.controller';

describe('passwordResetController', () => {
  let unit: PasswordResetController;
  let passwordResetService: Mocked<PasswordResetService>;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(PasswordResetController).compile();

    unit = testBed.unit;
    passwordResetService = testBed.unitRef.get(PasswordResetService);
  });

  describe('forgot', () => {
    let body: EmailDto;

    beforeAll(() => {
      body = { email: faker.internet.email() };
    });

    it('should fail when service fails', () => {
      passwordResetService.request.mockThrow('request error');

      expect(() => unit.forgot(body)).toThrow('request error');
    });

    it('should succeed and not throw errors', () => {
      passwordResetService.request.mockReturnValue();

      expect(() => unit.forgot(body)).not.toThrow();
      expect(passwordResetService.request).toHaveBeenCalledWith(body.email);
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
});
