import type { SignUpDto } from '@hireline/contracts/auth';
import type { User } from '@hireline/contracts/user';
import type { IUserRepository } from '@module/user/interface';
import type { Mocked } from '@suites/unit';

import { faker } from '@faker-js/faker';
import { users } from '@hireline/database/schema';
import { userFactory } from '@hireline/generators/user';
import { USER_INJECT } from '@module/user/user.enum';
import { PasswordHasher } from '@nestjs/authentication';
import { ConflictException } from '@nestjs/common';
import { TestBed } from '@suites/unit';
import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import { CredentialsService } from './credentials.service';

describe('credentialsService', () => {
  let unit: CredentialsService;
  let userRepository: Mocked<IUserRepository>;
  let passwordHasher: Mocked<PasswordHasher>;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(CredentialsService).compile();

    unit = testBed.unit;
    userRepository = testBed.unitRef.get<IUserRepository>(USER_INJECT.REPOSITORY);
    passwordHasher = testBed.unitRef.get(PasswordHasher);
  });

  describe('register', () => {
    let body: SignUpDto;

    beforeEach(() => {
      body = {
        email: faker.internet.email(),
        name: faker.person.fullName(),
        password: faker.internet.password(),
      };
    });

    it('should fail when repository fails', async () => {
      userRepository.findFirst.mockRejectedValue('find error');

      await expect(unit.register(body)).rejects.toThrow('find error');
    });

    it('should fail when repository finds a user', async () => {
      userRepository.findFirst.mockResolvedValue({} as User);

      await expect(unit.register(body)).rejects.toThrow(ConflictException);
    });

    describe('no user found', () => {
      beforeAll(() => {
        userRepository.findFirst.mockResolvedValue(null);
      });

      it('should fail hasher fails', async () => {
        passwordHasher.hash.mockRejectedValue('hash error');

        await expect(unit.register(body)).rejects.toThrow('hash error');
      });

      it('should fail when repository creation fails', async () => {
        passwordHasher.hash.mockResolvedValue('hash');
        userRepository.create.mockRejectedValue('create error');

        await expect(unit.register(body)).rejects.toThrow('create error');
      });

      it('should return created user', async () => {
        const hash = 'hash';
        const user = userFactory.build();

        passwordHasher.hash.mockResolvedValue(hash);
        userRepository.create.mockResolvedValue(user);

        const result = await unit.register(body);

        expect(result).toEqual(user);
        expect(userRepository.findFirst).toHaveBeenCalledWith({ where: { email: body.email } });
        expect(passwordHasher.hash).toHaveBeenCalledWith(body.password);
        expect(userRepository.create).toHaveBeenCalledWith({
          email: body.email,
          name: body.name,
          passwordHash: hash,
        });
      });
    });
  });

  describe('verify', () => {
    let email: string;
    let password: string;

    beforeEach(() => {
      email = faker.internet.email();
      password = faker.internet.password();
    });

    it('should fail when fail fails to find', async () => {
      userRepository.findFirst.mockRejectedValue('find error');

      await expect(unit.verify(email, password)).rejects.toThrow('find error');
    });

    it('should fail when password hasher fails to verify', async () => {
      userRepository.findFirst.mockResolvedValue(null);
      passwordHasher.verify.mockRejectedValue('verify error');

      await expect(unit.verify(email, password)).rejects.toThrow('verify error');
    });

    it('should return null when password hash exists but is invalid', async () => {
      const user = userFactory.build();

      userRepository.findFirst.mockResolvedValue(user);
      passwordHasher.verify.mockResolvedValue(false);

      const result = await unit.verify(email, password);

      expect(result).toBeNull();
    });

    it('should return null when user not found password is valid', async () => {
      userRepository.findFirst.mockResolvedValue(null);
      passwordHasher.verify.mockResolvedValue(true);

      const result = await unit.verify(email, password);

      expect(result).toBeNull();
    });

    describe('verification success', () => {
      const user = userFactory.build();

      beforeAll(() => {
        userRepository.findFirst.mockResolvedValue(user);
        passwordHasher.verify.mockResolvedValue(true);
      });

      it('should fail when needs rehash fails', async () => {
        passwordHasher.needsRehash.mockImplementation(() => {
          throw new Error('rehash error');
        });

        await expect(unit.verify(email, password)).rejects.toThrow('rehash error');
      });

      it('should return user when no rehashing needed', async () => {
        passwordHasher.needsRehash.mockReturnValue(false);

        const result = await unit.verify(email, password);

        expect(result).toEqual(user);
        expect(userRepository.findFirst).toHaveBeenCalledWith({ where: { email } });
        expect(passwordHasher.verify).toHaveBeenCalledWith(password, user.passwordHash);
        expect(passwordHasher.needsRehash).toHaveBeenCalledWith(user.passwordHash);
      });

      describe('password needs rehash', () => {
        beforeAll(() => {
          passwordHasher.needsRehash.mockReturnValue(true);
        });

        it('should fail when hashing fails', async () => {
          passwordHasher.hash.mockRejectedValue('hash error');

          await expect(unit.verify(email, password)).rejects.toThrow('hash error');
        });

        it('should fail when repository fails to update', async () => {
          passwordHasher.hash.mockResolvedValue('');
          userRepository.update.mockRejectedValue('update error');

          await expect(unit.verify(email, password)).rejects.toThrow('update error');
        });

        it('should rehash password and return found user', async () => {
          passwordHasher.hash.mockResolvedValue('');
          userRepository.update.mockResolvedValue([]);

          const result = await unit.verify(email, password);

          expect(result).toEqual(user);
          expect(passwordHasher.hash).toHaveBeenCalledWith(password);
          expect(userRepository.update).toHaveBeenCalledWith(eq(users.id, user.id), {
            passwordHash: '',
          });
        });
      });
    });
  });
});
