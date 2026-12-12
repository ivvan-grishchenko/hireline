import type { Database } from '@hireline/database/schema';
import type { RefreshTokenRecord } from '@nestjs/authentication';
import type { QueryResult } from 'pg';

import { faker } from '@faker-js/faker';
import { refreshTokens } from '@hireline/database/schema';
import { getDrizzleToken } from '@nestjs/drizzle';
import { TestBed } from '@suites/unit';
import { chainMock } from 'chain-mock';
import { and, eq, isNull, lte } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import { RefreshTokenAuthStore } from './refresh-token.store';

describe('refreshTokenAuthStore', () => {
  let unit: RefreshTokenAuthStore;
  const db = chainMock<Database>();

  beforeAll(async () => {
    const testBed = await TestBed.solitary(RefreshTokenAuthStore)
      .mock(getDrizzleToken())
      .final(db)
      .compile();

    unit = testBed.unit;
  });

  beforeEach(() => db.mockReset());

  describe('getRefreshToken', () => {
    let id: string;

    beforeEach(() => {
      id = faker.string.uuid();
    });

    it('should fail when selection fails', async () => {
      db.select.from.where.mockRejectedValue('select error');

      await expect(unit.getRefreshToken(id)).rejects.toThrow('select error');
    });

    it('should return undefined when the token does not exist', async () => {
      db.select.from.where.mockResolvedValue([]);

      const result = await unit.getRefreshToken(id);

      expect(result).toBeUndefined();
      expect(db.select.from.where).toHaveBeenChainCalledExactlyOnceWith(
        [],
        [refreshTokens],
        [eq(refreshTokens.id, id)],
      );
    });

    it('should return the token without the revoked flag and null columns', async () => {
      const record: RefreshTokenRecord = {
        createdAt: faker.date.recent(),
        expiresAt: faker.date.future(),
        familyExpiresAt: faker.date.future(),
        familyId: faker.string.uuid(),
        id,
        userId: faker.string.uuid(),
      };
      const row: typeof refreshTokens.$inferSelect = {
        ...record,
        claims: null,
        revoked: false,
        usedAt: null,
      };

      db.select.from.where.mockResolvedValue([row]);

      const result = await unit.getRefreshToken(id);

      expect(result).toEqual(record);
      expect(result).not.toHaveProperty('revoked');
      expect(result).not.toHaveProperty('usedAt');
      expect(result).not.toHaveProperty('claims');
    });
  });

  describe('saveRefreshToken', () => {
    let record: RefreshTokenRecord;

    beforeEach(() => {
      record = {
        createdAt: faker.date.recent(),
        expiresAt: faker.date.future(),
        familyExpiresAt: faker.date.future(),
        familyId: faker.string.uuid(),
        id: faker.string.uuid(),
        userId: faker.string.uuid(),
      };
    });

    it('should fail when insertion fails', async () => {
      db.insert.values.mockRejectedValue('insert error');

      await expect(unit.saveRefreshToken(record)).rejects.toThrow('insert error');
      expect(db.delete.where).not.toHaveBeenChainCalled();
    });

    it('should fail when pruning fails', async () => {
      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      db.delete.where.mockRejectedValue('delete error');

      await expect(unit.saveRefreshToken(record)).rejects.toThrow('delete error');
    });

    it('should save the token and prune expired families', async () => {
      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      db.delete.where.mockResolvedValue({} as QueryResult<never>);

      await expect(unit.saveRefreshToken(record)).resolves.not.toThrow();
      expect(db.insert.values).toHaveBeenChainCalledExactlyOnceWith([refreshTokens], [record]);
      expect(db.delete.where).toHaveBeenChainCalledExactlyOnceWith(
        [refreshTokens],
        [lte(refreshTokens.familyExpiresAt, record.createdAt)],
      );
    });
  });

  describe('markRefreshTokenUsed', () => {
    let id: string;
    let at: Date;

    beforeEach(() => {
      id = faker.string.uuid();
      at = faker.date.recent();
    });

    it('should fail when updating fails', async () => {
      db.update.set.where.returning.mockRejectedValue('update error');

      await expect(unit.markRefreshTokenUsed(id, at)).rejects.toThrow('update error');
    });

    it('should return true when this call marked the token used', async () => {
      db.update.set.where.returning.mockResolvedValue([{ id }]);

      const result = await unit.markRefreshTokenUsed(id, at);

      expect(result).toBe(true);
      expect(db.update.set.where.returning).toHaveBeenChainCalledExactlyOnceWith(
        [refreshTokens],
        [{ usedAt: at }],
        [and(eq(refreshTokens.id, id), isNull(refreshTokens.usedAt))],
        [{ id: refreshTokens.id }],
      );
    });

    it('should return false when the token was already used', async () => {
      db.update.set.where.returning.mockResolvedValue([]);

      const result = await unit.markRefreshTokenUsed(id, at);

      expect(result).toBe(false);
    });
  });

  describe('revokeRefreshTokenFamily', () => {
    let familyId: string;

    beforeEach(() => {
      familyId = faker.string.uuid();
    });

    it('should fail when updating fails', async () => {
      db.update.set.where.mockRejectedValue('update error');

      await expect(unit.revokeRefreshTokenFamily(familyId)).rejects.toThrow('update error');
    });

    it('should revoke every token of the family', async () => {
      db.update.set.where.mockResolvedValue({} as QueryResult<never>);

      await expect(unit.revokeRefreshTokenFamily(familyId)).resolves.not.toThrow();
      expect(db.update.set.where).toHaveBeenChainCalledExactlyOnceWith(
        [refreshTokens],
        [{ revoked: true }],
        [eq(refreshTokens.familyId, familyId)],
      );
    });
  });

  describe('isRefreshTokenFamilyRevoked', () => {
    let familyId: string;

    beforeEach(() => {
      familyId = faker.string.uuid();
    });

    it('should fail when selection fails', async () => {
      db.select.from.where.limit.mockRejectedValue('select error');

      await expect(unit.isRefreshTokenFamilyRevoked(familyId)).rejects.toThrow('select error');
    });

    it('should return true when the family has a revoked token', async () => {
      db.select.from.where.limit.mockResolvedValue([{ id: faker.string.uuid() }]);

      const result = await unit.isRefreshTokenFamilyRevoked(familyId);

      expect(result).toBe(true);
      expect(db.select.from.where.limit).toHaveBeenChainCalledExactlyOnceWith(
        [{ id: refreshTokens.id }],
        [refreshTokens],
        [and(eq(refreshTokens.familyId, familyId), eq(refreshTokens.revoked, true))],
        [1],
      );
    });

    it('should return false when the family has no revoked token', async () => {
      db.select.from.where.limit.mockResolvedValue([]);

      const result = await unit.isRefreshTokenFamilyRevoked(familyId);

      expect(result).toBe(false);
    });
  });

  describe('revokeUserRefreshTokens', () => {
    let userId: string;

    beforeEach(() => {
      userId = faker.string.uuid();
    });

    it('should fail when updating fails', async () => {
      db.update.set.where.mockRejectedValue('update error');

      await expect(unit.revokeUserRefreshTokens(userId)).rejects.toThrow('update error');
    });

    it('should revoke every token of the user', async () => {
      db.update.set.where.mockResolvedValue({} as QueryResult<never>);

      await expect(unit.revokeUserRefreshTokens(userId)).resolves.not.toThrow();
      expect(db.update.set.where).toHaveBeenChainCalledExactlyOnceWith(
        [refreshTokens],
        [{ revoked: true }],
        [eq(refreshTokens.userId, userId)],
      );
    });
  });
});
