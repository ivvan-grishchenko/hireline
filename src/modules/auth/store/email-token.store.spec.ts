import type { Database } from '@hireline/database/schema';
import type { EmailTokenPurpose, EmailTokenRecord } from '@nestjs/authentication';
import type { Mocked } from '@suites/unit';
import type { QueryResult } from 'pg';

import { faker } from '@faker-js/faker';
import { emailTokens } from '@hireline/database/schema';
import { getDrizzleToken } from '@nestjs/drizzle';
import { TestBed } from '@suites/unit';
import { chainMock } from 'chain-mock';
import { and, eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import type { IStoreService } from '../interface';

import { AUTH_INJECT } from '../auth.enum';
import { EmailTokenAuthStore } from './email-token.store';

describe('emailTokenAuthStore', () => {
  let unit: EmailTokenAuthStore;
  let storeService: Mocked<IStoreService>;
  const db = chainMock<Database>();

  beforeAll(async () => {
    const testBed = await TestBed.solitary(EmailTokenAuthStore)
      .mock(getDrizzleToken())
      .final(db)
      .compile();

    unit = testBed.unit;
    storeService = testBed.unitRef.get<IStoreService>(AUTH_INJECT.STORE_SERVICE);
  });

  beforeEach(() => {
    db.mockReset();
    storeService.trim.mockReset();
  });

  describe('saveEmailToken', () => {
    let record: EmailTokenRecord;

    beforeEach(() => {
      record = {
        createdAt: faker.date.recent(),
        email: faker.internet.email(),
        expiresAt: faker.date.future(),
        id: faker.string.uuid(),
        purpose: 'email-verification',
        userId: faker.string.uuid(),
      };
    });

    it('should fail when insertion fails', async () => {
      db.insert.values.mockRejectedValue('insert error');

      await expect(unit.saveEmailToken(record)).rejects.toThrow('insert error');
      expect(storeService.trim).not.toHaveBeenCalled();
    });

    it('should fail when trimming fails', async () => {
      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      storeService.trim.mockRejectedValue('trim error');

      await expect(unit.saveEmailToken(record)).rejects.toThrow('trim error');
    });

    it('should save the token and trim the table', async () => {
      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      storeService.trim.mockResolvedValue();

      await expect(unit.saveEmailToken(record)).resolves.not.toThrow();
      expect(db.insert.values).toHaveBeenChainCalledExactlyOnceWith([emailTokens], [record]);
      expect(storeService.trim).toHaveBeenCalledExactlyOnceWith(emailTokens, record.createdAt);
    });
  });

  describe('consumeEmailToken', () => {
    let id: string;
    let purpose: EmailTokenPurpose;

    beforeEach(() => {
      id = faker.string.uuid();
      purpose = faker.helpers.arrayElement(['email-verification', 'password-reset']);
    });

    it('should fail when deletion fails', async () => {
      db.delete.where.returning.mockRejectedValue('delete error');

      await expect(unit.consumeEmailToken(id, purpose)).rejects.toThrow('delete error');
    });

    it('should return undefined when no token matches', async () => {
      db.delete.where.returning.mockResolvedValue([]);

      const result = await unit.consumeEmailToken(id, purpose);

      expect(result).toBeUndefined();
      expect(db.delete.where.returning).toHaveBeenChainCalledExactlyOnceWith(
        [emailTokens],
        [and(eq(emailTokens.id, id), eq(emailTokens.purpose, purpose))],
        [],
      );
    });

    it('should return the consumed token without null columns', async () => {
      const record: EmailTokenRecord = {
        createdAt: faker.date.recent(),
        email: faker.internet.email(),
        expiresAt: faker.date.future(),
        id,
        purpose,
        userId: faker.string.uuid(),
      };
      const row: typeof emailTokens.$inferSelect = { ...record, fingerprint: null };

      db.delete.where.returning.mockResolvedValue([row]);

      const result = await unit.consumeEmailToken(id, purpose);

      expect(result).toEqual(record);
      expect(result).not.toHaveProperty('fingerprint');
    });
  });

  describe('deleteUserEmailTokens', () => {
    let userId: string;
    let purpose: EmailTokenPurpose;

    beforeEach(() => {
      userId = faker.string.uuid();
      purpose = faker.helpers.arrayElement(['email-verification', 'password-reset']);
    });

    it('should fail when deletion fails', async () => {
      db.delete.where.mockRejectedValue('delete error');

      await expect(unit.deleteUserEmailTokens(userId, purpose)).rejects.toThrow('delete error');
    });

    it('should delete the user tokens of the given purpose', async () => {
      db.delete.where.mockResolvedValue({} as QueryResult<never>);

      await expect(unit.deleteUserEmailTokens(userId, purpose)).resolves.not.toThrow();
      expect(db.delete.where).toHaveBeenChainCalledExactlyOnceWith(
        [emailTokens],
        [and(eq(emailTokens.userId, userId), eq(emailTokens.purpose, purpose))],
      );
    });
  });
});
