import type { User } from '@hireline/contracts/user';
import type { IssuedSession, SessionRecord } from '@nestjs/authentication';
import type { Mocked } from '@suites/unit';

import { faker } from '@faker-js/faker';
import { userFactory } from '@hireline/generators/user';
import { MfaService, SessionService, SignInService, TokenService } from '@nestjs/authentication';
import { UnauthorizedException } from '@nestjs/common';
import { TestBed } from '@suites/unit';
import { beforeAll, describe, expect } from 'vitest';

import { MfaController } from './mfa.controller';

describe('MfaController', () => {
  let unit: MfaController;
  let mfaService: Mocked<MfaService>;
  let signInService: Mocked<SignInService>;
  let sessionService: Mocked<SessionService>;
  let tokenService: Mocked<TokenService>;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(MfaController).compile();

    unit = testBed.unit;
    mfaService = testBed.unitRef.get(MfaService);
    signInService = testBed.unitRef.get(SignInService);
    sessionService = testBed.unitRef.get(SessionService);
    tokenService = testBed.unitRef.get(TokenService);
  });

  describe('enroll', () => {
    let user: User;

    beforeAll(() => {
      user = userFactory.build();
    });

    it('should fail when service fails to enroll', async () => {
      mfaService.enroll.mockRejectedValue('enroll error');

      await expect(unit.enroll(user)).rejects.toThrow('enroll error');
    });

    it('should successfully enroll when service returns response', async () => {
      const enrollResponse = { secret: faker.string.uuid(), uri: faker.internet.url() };

      mfaService.enroll.mockResolvedValue(enrollResponse);

      const response = await unit.enroll(user);

      expect(response).toEqual(enrollResponse);
      expect(mfaService.enroll).toHaveBeenCalledWith(user.id, user.email);
    });
  });

  describe('replace', () => {
    let user: User;

    beforeAll(() => {
      user = userFactory.build();
    });

    it('should fail when service fails to enroll', async () => {
      mfaService.enroll.mockRejectedValue('enroll error');

      await expect(unit.replace(user)).rejects.toThrow('enroll error');
    });

    it('should successfully replace when service returns response', async () => {
      const enrollResponse = { secret: faker.string.uuid(), uri: faker.internet.url() };

      mfaService.enroll.mockResolvedValue(enrollResponse);

      const response = await unit.replace(user);

      expect(response).toEqual(enrollResponse);
      expect(mfaService.enroll).toHaveBeenCalledWith(user.id, user.email, { replace: true });
    });
  });

  describe('confirm', () => {
    let userId: string;
    let code: string;

    beforeAll(() => {
      userId = faker.string.uuid();
      code = faker.string.hexadecimal();
    });

    it('should fail when sing in service fails to confirm', async () => {
      signInService.confirmMfa.mockRejectedValue('confirm error');

      await expect(unit.confirm(userId, code)).rejects.toThrow('confirm error');
    });

    it('should throw unauthorized when confirmation returns false', async () => {
      signInService.confirmMfa.mockResolvedValue(false);

      await expect(unit.confirm(userId, code)).rejects.toThrow(UnauthorizedException);
    });

    describe('successfully confirmation', () => {
      beforeAll(() => signInService.confirmMfa.mockResolvedValue(true));

      it('should fail when recovery codes generation fails', async () => {
        mfaService.generateRecoveryCodes.mockRejectedValue('codes error');

        await expect(unit.confirm(userId, code)).rejects.toThrow('codes error');
      });

      it('should successfully return recovery codes', async () => {
        const recoveryCodes = [faker.string.alphanumeric()];

        mfaService.generateRecoveryCodes.mockResolvedValue(recoveryCodes);

        const response = await unit.confirm(userId, code);

        expect(response).toEqual({ recoveryCodes });
        expect(signInService.confirmMfa).toHaveBeenCalledWith(userId, code);
        expect(mfaService.generateRecoveryCodes).toHaveBeenCalledWith(userId);
      });
    });
  });

  describe('verify', () => {
    let code: string | undefined;
    let recoveryCode: string | undefined;

    beforeAll(() => {
      code = faker.string.alphanumeric();
      recoveryCode = faker.string.alphanumeric();
    });

    it('should fail when service fails to complete mfa', async () => {
      signInService.completeMfa.mockRejectedValue('complete error');

      await expect(unit.verify(code, recoveryCode)).rejects.toThrow('complete error');
    });

    it('should fail when service does not return issued session', async () => {
      signInService.completeMfa.mockResolvedValue(null);

      await expect(unit.verify(code, recoveryCode)).rejects.toThrow(UnauthorizedException);
    });

    it('should return correct response from issued session', async () => {
      const issuedSession = { session: { mfa: 'verified' } } as IssuedSession;

      signInService.completeMfa.mockResolvedValue(issuedSession);

      const result = await unit.verify(code, recoveryCode);

      expect(result).toEqual({ mfa: issuedSession.session.mfa });
      expect(signInService.completeMfa).toHaveBeenCalledWith({ code, recoveryCode });
    });
  });

  describe('disable', () => {
    let userId: string;
    let current: SessionRecord;
    let code: string;

    beforeAll(() => {
      userId = faker.string.uuid();
      current = {
        createdAt: faker.date.recent(),
        expiresAt: faker.date.future(),
        id: faker.string.uuid(),
        lastActiveAt: faker.date.recent(),
        userId,
      };
      code = faker.string.alphanumeric();
    });

    it('should fail when totp verification fails', async () => {
      mfaService.verifyTotp.mockRejectedValue('verification error');

      await expect(unit.disable(userId, current, code)).rejects.toThrow('verification error');
    });

    it('should throw unauthorized when verification returns false', async () => {
      mfaService.verifyTotp.mockResolvedValue(false);

      await expect(unit.disable(userId, current, code)).rejects.toThrow(UnauthorizedException);
    });

    describe('successfull totp verification', () => {
      beforeAll(() => mfaService.verifyTotp.mockResolvedValue(true));

      it('should fail if mfa disable fails', async () => {
        mfaService.disable.mockRejectedValue('disable error');

        await expect(unit.disable(userId, current, code)).rejects.toThrow('disable error');
      });

      it('should fail if session revoke all fails', async () => {
        mfaService.disable.mockResolvedValue();

        sessionService.revokeAll.mockRejectedValue('revoke error');

        await expect(unit.disable(userId, current, code)).rejects.toThrow('revoke error');
        expect(mfaService.verifyTotp).toHaveBeenCalledWith(userId, code);
        expect(mfaService.disable).toHaveBeenCalledWith(userId);
      });

      it('should fail if token revoke all fails', async () => {
        mfaService.disable.mockResolvedValue();
        sessionService.revokeAll.mockResolvedValue();

        tokenService.revokeAll.mockRejectedValue('revoke error');

        await expect(unit.disable(userId, current, code)).rejects.toThrow('revoke error');
        expect(sessionService.revokeAll).toHaveBeenCalledWith(userId, { except: current.id });
      });

      it('should successfully revoke all tokens and session', async () => {
        mfaService.disable.mockResolvedValue();
        sessionService.revokeAll.mockResolvedValue();
        tokenService.revokeAll.mockResolvedValue();

        await expect(unit.disable(userId, current, code)).resolves.not.toThrow();
        expect(tokenService.revokeAll).toHaveBeenCalledWith(userId);
      });
    });
  });
});
