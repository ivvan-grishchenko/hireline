import type { User } from '@hireline/contracts/user';
import type { Database } from '@hireline/database/schema';
import type { QueryResult } from 'pg';
import type { MockInstance } from 'vitest';

import { faker } from '@faker-js/faker';
import { userIdentities, users } from '@hireline/database/schema';
import { userFactory } from '@hireline/generators/user';
import { getDrizzleToken } from '@nestjs/drizzle';
import { TestBed } from '@suites/unit';
import { chainMock } from 'chain-mock';
import { eq } from 'drizzle-orm';
import { afterEach, beforeAll, beforeEach, describe, expect, vi } from 'vitest';

import { UserRepository } from './user.repository';

describe('userRepository', () => {
  let unit: UserRepository;
  const mockDb = chainMock<Database>();

  beforeAll(async () => {
    const testBed = await TestBed.solitary(UserRepository)
      .mock(getDrizzleToken())
      .final(mockDb)
      .compile();

    unit = testBed.unit;
  });

  beforeEach(() => mockDb.mockReset());

  describe('findByIdentity', () => {
    let provider: string;
    let subject: string;

    beforeEach(() => {
      provider = faker.lorem.word();
      subject = faker.lorem.word();
    });

    it('should fail when db fails to find first', async () => {
      mockDb.query.userIdentities.findFirst.mockRejectedValue('find error');

      await expect(unit.findByIdentity(provider, subject)).rejects.toThrow('find error');
    });

    it('should return null when find returns undefined', async () => {
      mockDb.query.userIdentities.findFirst.mockResolvedValue(undefined);

      const result = await unit.findByIdentity(provider, subject);

      expect(result).toBeNull();
    });

    describe('found identity', () => {
      let userId: string;
      let userIdentity: { userId: string };
      let findFirstSpy: MockInstance;

      beforeEach(() => {
        userId = faker.string.uuid();
        userIdentity = { userId };

        mockDb.query.userIdentities.findFirst.mockResolvedValue(userIdentity);
        findFirstSpy = vi.spyOn(unit, 'findFirst');
      });

      afterEach(() => findFirstSpy.mockRestore());

      it('should fail when user find first fails', async () => {
        findFirstSpy.mockRejectedValue('find error');

        await expect(unit.findByIdentity(provider, subject)).rejects.toThrow('find error');
      });

      it('should return user found result', async () => {
        const user = userFactory.build({ id: userId });

        findFirstSpy.mockResolvedValue(user);

        const result = await unit.findByIdentity(provider, subject);

        expect(result).toEqual(user);
        expect(mockDb.query.userIdentities.findFirst).toHaveBeenCalledWith({
          columns: { userId: true },
          where: { provider, subject },
        });
        expect(findFirstSpy).toHaveBeenCalledWith({ where: { id: userId } });
      });
    });
  });

  describe('linkIdentity', () => {
    let id: string;
    let provider: string;
    let subject: string;
    let findFirstSpy: MockInstance;

    beforeEach(() => {
      id = faker.string.uuid();
      provider = faker.lorem.word();
      subject = faker.lorem.word();

      findFirstSpy = vi.spyOn(unit, 'findFirst');
    });

    afterEach(() => findFirstSpy.mockRestore());

    it('should fail when insertion fails', async () => {
      mockDb.insert.values.mockRejectedValue('insert error');

      await expect(unit.linkIdentity(id, provider, subject)).rejects.toThrow('insert error');
    });

    it('should fail when find first fails', async () => {
      mockDb.insert.values.mockResolvedValue({} as QueryResult<never>);
      findFirstSpy.mockRejectedValue('find error');

      await expect(unit.linkIdentity(id, provider, subject)).rejects.toThrow('find error');
    });

    it('should return found user', async () => {
      const user = userFactory.build({ id });

      mockDb.insert.values.mockResolvedValue({} as QueryResult<never>);
      findFirstSpy.mockResolvedValue(user);

      const result = await unit.linkIdentity(id, provider, subject);

      expect(result).toEqual(user);
      expect(mockDb.insert.values).toHaveBeenChainCalledExactlyOnceWith(
        [userIdentities],
        [{ provider, subject, userId: id }],
      );
      expect(findFirstSpy).toHaveBeenCalledWith({ where: { id } });
    });
  });

  describe('markEmailVerified', () => {
    let id: string;
    let email: string;
    let findFirstSpy: MockInstance;

    beforeEach(() => {
      id = faker.string.uuid();
      email = faker.internet.email();

      findFirstSpy = vi.spyOn(unit, 'findFirst');
    });

    afterEach(() => findFirstSpy.mockRestore());

    it('should fail when find first fails', async () => {
      findFirstSpy.mockRejectedValue('find error');

      await expect(unit.markEmailVerified(id, email)).rejects.toThrow('find error');
    });

    it('should return false when nothing found', async () => {
      findFirstSpy.mockResolvedValue(null);

      const result = await unit.markEmailVerified(id, email);

      expect(result).toBeFalsy();
    });

    it('should return false when found email does not match', async () => {
      findFirstSpy.mockResolvedValue({ email: 'test' });

      const result = await unit.markEmailVerified(id, email);

      expect(result).toBeFalsy();
    });

    describe('found correct user', () => {
      let user: User;

      beforeEach(() => {
        user = userFactory.build({ email });

        findFirstSpy.mockResolvedValue(user);
      });

      it('should fail when update fails', async () => {
        mockDb.update.set.where.mockRejectedValue('update error');

        await expect(unit.markEmailVerified(id, email)).rejects.toThrow('update error');
      });

      it('should return true', async () => {
        mockDb.update.set.where.mockResolvedValue({} as QueryResult<never>);

        const result = await unit.markEmailVerified(id, email);

        expect(result).toBeTruthy();
        expect(findFirstSpy).toHaveBeenCalledExactlyOnceWith({ where: { id } });
        expect(mockDb.update.set.where).toHaveBeenChainCalledExactlyOnceWith(
          [users],
          [{ emailVerified: true }],
          [eq(users.id, id)],
        );
      });
    });
  });
});
