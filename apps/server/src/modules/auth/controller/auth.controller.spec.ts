import type { SignInDto, SignUpDto } from '@hireline/contracts/auth';
import type { User } from '@hireline/contracts/user';
import type { IssuedSession, SessionRecord } from '@nestjs/authentication';
import type { Mocked } from '@suites/unit';

import { faker } from '@faker-js/faker';
import { userFactory } from '@hireline/generators/user';
import { EmailVerificationService, SessionService, SignInService } from '@nestjs/authentication';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { TestBed } from '@suites/unit';
import { beforeAll, describe, expect } from 'vitest';

import type { ICredentialsService } from '../interface';

import { AUTH_INJECT } from '../auth.enum';
import { AuthController } from './auth.controller';

describe('AuthController', () => {
  let unit: AuthController;
  let credentialsService: Mocked<ICredentialsService>;
  let signInService: Mocked<SignInService>;
  let emailVerificationService: Mocked<EmailVerificationService>;
  let sessionService: Mocked<SessionService>;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(AuthController).compile();

    unit = testBed.unit;
    credentialsService = testBed.unitRef.get<ICredentialsService>(AUTH_INJECT.CREDENTIALS_SERVICE);
    signInService = testBed.unitRef.get(SignInService);
    emailVerificationService = testBed.unitRef.get(EmailVerificationService);
    sessionService = testBed.unitRef.get(SessionService);
  });

  describe('me', () => {
    it('should return the current user', () => {
      const user = userFactory.build({ emailVerified: true });

      expect(unit.me(user)).toEqual(user);
    });

    it('should return the current user before the email is verified', () => {
      const user = userFactory.build({ emailVerified: false });

      const result = unit.me(user);

      expect(result).toEqual(user);
      expect(result.emailVerified).toBe(false);
    });
  });

  describe('list', () => {
    let userId: string;
    let currentSession: SessionRecord;

    beforeAll(() => {
      userId = faker.string.uuid();
      currentSession = {
        createdAt: new Date(),
        expiresAt: faker.date.future(),
        id: faker.string.uuid(),
        lastActiveAt: faker.date.past(),
        userId,
      };
    });

    it('should throw an error if session service fails', async () => {
      sessionService.list.mockRejectedValue(new Error('session error'));

      await expect(unit.list(userId, currentSession)).rejects.toThrow('session error');
    });

    it('should return resulting object from found sessions', async () => {
      const foundSessions = [currentSession];

      sessionService.list.mockResolvedValue(foundSessions);

      const response = await unit.list(userId, currentSession);
      expect(response).toEqual([
        {
          createdAt: currentSession.createdAt,
          current: true,
          id: currentSession.id,
          lastActiveAt: currentSession.lastActiveAt,
          userAgent: null,
        },
      ]);
      expect(sessionService.list).toHaveBeenCalledWith(userId);
    });
  });

  describe('revoke', () => {
    let userId: string;
    let id: string;

    beforeAll(() => {
      userId = faker.string.uuid();
      id = faker.string.uuid();
    });

    it('should fail if session service fails', async () => {
      sessionService.revoke.mockRejectedValue('revoke error');

      await expect(unit.revoke(userId, id)).rejects.toThrow('revoke error');
    });

    it('should should throw not found exception if it is not revoked', async () => {
      sessionService.revoke.mockResolvedValue(false);

      await expect(unit.revoke(userId, id)).rejects.toThrow(NotFoundException);
    });

    it('should resolve if session revoked', async () => {
      sessionService.revoke.mockResolvedValue(true);

      await expect(unit.revoke(userId, id)).resolves.not.toThrow();
      expect(sessionService.revoke).toHaveBeenCalledWith(id, { userId });
    });
  });

  describe('signOut', () => {
    it('should throw if sign in service fails', async () => {
      signInService.signOut.mockRejectedValue('sign out error');

      await expect(unit.signOut()).rejects.toThrow('sign out error');
    });

    it('should throw unauthorized if sign out falsy', async () => {
      signInService.signOut.mockResolvedValue(false);

      await expect(unit.signOut()).rejects.toThrow(UnauthorizedException);
    });

    it('should successfully sign out on service success', async () => {
      signInService.signOut.mockResolvedValue(true);

      await expect(unit.signOut()).resolves.not.toThrow();
    });
  });

  describe('signOutEverywhere', () => {
    let userId: string;

    beforeAll(() => (userId = faker.string.uuid()));

    it('should fail if service fails', async () => {
      signInService.signOutEverywhere.mockRejectedValue('everywhere error');

      await expect(unit.signOutEverywhere(userId)).rejects.toThrow('everywhere error');
    });

    it('should succeed on service success', async () => {
      signInService.signOutEverywhere.mockResolvedValue();

      await expect(unit.signOutEverywhere(userId)).resolves.not.toThrow();
      expect(signInService.signOutEverywhere).toHaveBeenCalledWith(userId);
    });
  });

  describe('signUp', () => {
    let body: SignUpDto;

    beforeAll(() => {
      body = { email: faker.internet.email(), password: faker.internet.password() };
    });

    it('should fail if credentials service fails', async () => {
      credentialsService.register.mockRejectedValue('register error');

      await expect(unit.signUp(body)).rejects.toThrow('register error');
    });

    describe('user successfully registered', () => {
      let user: User;

      beforeAll(() => {
        user = userFactory.build();

        credentialsService.register.mockResolvedValue(user);
      });

      it('should fail when sign up fails', async () => {
        signInService.signIn.mockRejectedValue('sign in error');

        await expect(unit.signUp(body)).rejects.toThrow('sign in error');
        expect(credentialsService.register).toHaveBeenCalledWith(body);
      });

      describe('user successfully signed in', () => {
        beforeAll(() => {
          signInService.signIn.mockResolvedValue({} as IssuedSession);
        });

        it('should fail if email verification fails', async () => {
          emailVerificationService.send.mockRejectedValue('email error');

          await expect(unit.signUp(body)).rejects.toThrow('email error');
        });

        it('should return user on success', async () => {
          emailVerificationService.send.mockResolvedValue({ expiresAt: new Date() });

          const result = await unit.signUp(body);

          expect(result).toEqual(user);
          expect(emailVerificationService.send).toHaveBeenCalledWith(user);
        });
      });
    });
  });

  describe('signIn', () => {
    let body: SignInDto;

    beforeAll(() => {
      body = { email: faker.internet.email(), password: faker.internet.password() };
    });

    it('should fail when verification fails', async () => {
      credentialsService.verify.mockRejectedValue('verify error');

      await expect(unit.signIn(body)).rejects.toThrow('verify error');
    });

    it('should throw unauthorized when verify returns null', async () => {
      credentialsService.verify.mockResolvedValue(null);

      await expect(unit.signIn(body)).rejects.toThrow(UnauthorizedException);
    });

    describe('verification successfully', () => {
      let user: User;

      beforeAll(() => {
        user = userFactory.build();

        credentialsService.verify.mockResolvedValue(user);
      });

      it('should fail when sign in service fails', async () => {
        signInService.signIn.mockRejectedValue('sign in error');

        await expect(unit.signIn(body)).rejects.toThrow('sign in error');
        expect(credentialsService.verify).toHaveBeenCalledWith(body.email, body.password);
      });

      describe('sign in service success', () => {
        let issuedSession: IssuedSession;

        beforeAll(() => {
          issuedSession = {
            cookie: faker.internet.jwt(),
            session: {
              createdAt: faker.date.recent(),
              expiresAt: faker.date.future(),
              id: faker.string.uuid(),
              lastActiveAt: faker.date.past(),
              mfa: 'pending',
              userId: faker.string.uuid(),
            },
            token: faker.internet.jwt(),
          };

          signInService.signIn.mockResolvedValue(issuedSession);
        });

        it('should return correct response', async () => {
          const result = await unit.signIn(body);

          expect(result).toEqual({ mfaRequired: true });
          expect(signInService.signIn).toHaveBeenCalledWith(user.id, { method: 'password' });
        });
      });
    });
  });
});
