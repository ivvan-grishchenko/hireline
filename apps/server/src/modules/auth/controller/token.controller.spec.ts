import type { User } from '@hireline/contracts/user';
import type { Mocked } from '@suites/unit';

import { faker } from '@faker-js/faker';
import { userFactory } from '@hireline/generators/user';
import { TokenService } from '@nestjs/authentication';
import { UnprocessableEntityException } from '@nestjs/common';
import { TestBed } from '@suites/unit';
import { beforeAll, describe, expect } from 'vitest';

import type { RefreshTokenDto, TokenRequestDto } from '../dto';
import type { ICredentialsService } from '../interface';

import { AUTH_INJECT } from '../auth.enum';
import { TokenController } from './token.controller';

describe('tokenController', () => {
  let unit: TokenController;
  let credentialsService: Mocked<ICredentialsService>;
  let tokenService: Mocked<TokenService>;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(TokenController).compile();

    unit = testBed.unit;
    credentialsService = testBed.unitRef.get<ICredentialsService>(AUTH_INJECT.CREDENTIALS_SERVICE);
    tokenService = testBed.unitRef.get(TokenService);
  });

  describe('issue', () => {
    let body: TokenRequestDto;

    beforeAll(() => {
      body = {
        code: faker.string.alphanumeric(),
        email: faker.internet.email(),
        password: faker.internet.password(),
        recoveryCode: faker.string.alphanumeric(),
      };
    });

    it('should fail when service fails', async () => {
      credentialsService.verify.mockRejectedValue('verify error');

      await expect(unit.issue(body)).rejects.toThrow('verify error');
    });

    it('should throw unprocessable when service returns null', async () => {
      credentialsService.verify.mockResolvedValue(null);

      await expect(unit.issue(body)).rejects.toThrow(UnprocessableEntityException);
    });

    describe('service verifies', () => {
      let user: User;

      beforeAll(() => {
        user = userFactory.build();

        credentialsService.verify.mockResolvedValue(user);
      });

      it('should fail when token service fails', async () => {
        tokenService.issue.mockRejectedValue('issue error');

        await expect(unit.issue(body)).rejects.toThrow('issue error');
      });

      it('should return correct response when service succeeds', async () => {
        const issueResult = {
          accessToken: faker.internet.jwt(),
          expiresIn: faker.date.future().getUTCMilliseconds(),
          refreshToken: faker.internet.jwt(),
        };

        tokenService.issue.mockResolvedValue(issueResult);

        const result = await unit.issue(body);

        expect(result).toEqual(issueResult);
        expect(credentialsService.verify).toHaveBeenCalledWith(body.email, body.password);
        expect(tokenService.issue).toHaveBeenCalledWith(user.id, {
          claims: { amr: ['pwd'] },
          method: 'password',
          secondFactor: { code: body.code, recoveryCode: body.recoveryCode },
        });
      });
    });
  });

  describe('refresh', () => {
    let body: RefreshTokenDto;

    beforeAll(() => {
      body = { refreshToken: faker.internet.jwt() };
    });

    it('should fail when service fails', async () => {
      tokenService.refresh.mockRejectedValue('refresh error');

      await expect(unit.refresh(body)).rejects.toThrow('refresh error');
    });

    it('should return correct response when service succeeds', async () => {
      const refreshResponse = {
        accessToken: faker.internet.jwt(),
        expiresIn: faker.date.future().getUTCMilliseconds(),
        refreshToken: faker.internet.jwt(),
      };

      tokenService.refresh.mockResolvedValue(refreshResponse);

      const response = await unit.refresh(body);

      expect(response).toEqual(refreshResponse);
      expect(tokenService.refresh).toHaveBeenCalledWith(body.refreshToken);
    });
  });

  describe('revoke', () => {
    let body: RefreshTokenDto;

    beforeAll(() => {
      body = { refreshToken: faker.internet.jwt() };
    });

    it('should fail when service fails', async () => {
      tokenService.revoke.mockRejectedValue('revoke error');

      await expect(unit.revoke(body)).rejects.toThrow('revoke error');
    });

    it('should return correct response when service succeeds', async () => {
      tokenService.revoke.mockResolvedValue(true);

      await expect(unit.revoke(body)).resolves.not.toThrow();
      expect(tokenService.revoke).toHaveBeenCalledWith(body.refreshToken);
    });
  });
});
