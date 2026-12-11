import type { Database } from '@hireline/database/schema';
import type { TotpRecord } from '@nestjs/authentication';
import type { ChainMock } from 'chain-mock';
import type { QueryResult } from 'pg';

import { faker } from '@faker-js/faker';
import { mfaAuthenticators, mfaFailures, mfaRecoveryCodes } from '@hireline/database/schema';
import { getDrizzleToken } from '@nestjs/drizzle';
import { TestBed } from '@suites/unit';
import { chainMock } from 'chain-mock';
import { and, eq, gt, isNull, lt, lte, or, sql } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import { MfaAuthStore } from './mfa.store';

describe('mfaAuthStore', () => {
  let unit: MfaAuthStore;
  const db = chainMock<Database>();

  beforeAll(async () => {
    const testBed = await TestBed.solitary(MfaAuthStore)
      .mock(getDrizzleToken())
      .final(db)
      .compile();

    unit = testBed.unit;
  });

  beforeEach(() => db.mockReset());

  describe('getTotp', () => {
    let userId: string;

    beforeEach(() => {
      userId = faker.string.uuid();
    });

    it('should fail when selection fails', async () => {
      db.select.from.where.mockRejectedValue('select error');

      await expect(unit.getTotp(userId)).rejects.toThrow('select error');
    });

    it('should return undefined when no authenticator is stored', async () => {
      db.select.from.where.mockResolvedValue([]);

      const result = await unit.getTotp(userId);

      expect(result).toBeUndefined();
      expect(db.select.from.where).toHaveBeenChainCalledExactlyOnceWith(
        [],
        [mfaAuthenticators],
        [eq(mfaAuthenticators.userId, userId)],
      );
    });

    it('should return the record without the user id and null columns', async () => {
      const row: typeof mfaAuthenticators.$inferSelect = {
        confirmed: true,
        lastUsedStep: null,
        pendingSecret: null,
        secret: faker.string.uuid(),
        userId,
      };

      db.select.from.where.mockResolvedValue([row]);

      const result = await unit.getTotp(userId);

      expect(result).toEqual({ confirmed: row.confirmed, secret: row.secret });
      expect(result).not.toHaveProperty('userId');
      expect(result).not.toHaveProperty('lastUsedStep');
      expect(result).not.toHaveProperty('pendingSecret');
    });

    it('should return optional columns when present', async () => {
      const row: typeof mfaAuthenticators.$inferSelect = {
        confirmed: false,
        lastUsedStep: faker.number.int({ max: 100_000, min: 1 }),
        pendingSecret: faker.string.uuid(),
        secret: faker.string.uuid(),
        userId,
      };

      db.select.from.where.mockResolvedValue([row]);

      const result = await unit.getTotp(userId);

      expect(result).toEqual({
        confirmed: row.confirmed,
        lastUsedStep: row.lastUsedStep,
        pendingSecret: row.pendingSecret,
        secret: row.secret,
      });
    });
  });

  describe('saveTotp', () => {
    let userId: string;

    beforeEach(() => {
      userId = faker.string.uuid();
    });

    it('should fail when deleting fails', async () => {
      db.delete.where.mockRejectedValue('delete error');

      await expect(unit.saveTotp(userId, null)).rejects.toThrow('delete error');
    });

    it('should delete the authenticator when the record is null', async () => {
      db.delete.where.mockResolvedValue({} as QueryResult<never>);

      await expect(unit.saveTotp(userId, null)).resolves.not.toThrow();
      expect(db.delete.where).toHaveBeenChainCalledExactlyOnceWith(
        [mfaAuthenticators],
        [eq(mfaAuthenticators.userId, userId)],
      );
      expect(db.insert.values).not.toHaveBeenChainCalled();
    });

    it('should fail when upserting fails', async () => {
      const record: TotpRecord = {
        confirmed: true,
        secret: faker.string.uuid(),
      };

      db.insert.values.onConflictDoUpdate.mockRejectedValue('upsert error');

      await expect(unit.saveTotp(userId, record)).rejects.toThrow('upsert error');
    });

    it('should upsert the authenticator without lowering the claimed step', async () => {
      const record: TotpRecord = {
        confirmed: true,
        secret: faker.string.uuid(),
      };
      const values = {
        confirmed: record.confirmed,
        pendingSecret: null,
        secret: record.secret,
      };

      db.insert.values.onConflictDoUpdate.mockResolvedValue({} as QueryResult<never>);

      await expect(unit.saveTotp(userId, record)).resolves.not.toThrow();
      expect(db.insert.values.onConflictDoUpdate).toHaveBeenChainCalledExactlyOnceWith(
        [mfaAuthenticators],
        [{ ...values, lastUsedStep: record.lastUsedStep, userId }],
        [
          {
            set: {
              ...values,
              lastUsedStep: sql`greatest(${mfaAuthenticators.lastUsedStep}, excluded.last_used_step)`,
            },
            target: mfaAuthenticators.userId,
          },
        ],
      );
    });

    it('should keep an explicit pending secret and last used step', async () => {
      const record: TotpRecord = {
        confirmed: false,
        lastUsedStep: faker.number.int({ max: 100_000, min: 1 }),
        pendingSecret: faker.string.uuid(),
        secret: faker.string.uuid(),
      };

      db.insert.values.onConflictDoUpdate.mockResolvedValue({} as QueryResult<never>);

      await expect(unit.saveTotp(userId, record)).resolves.not.toThrow();
      expect(db.insert.values.onConflictDoUpdate).toHaveBeenChainCalledWith(
        [mfaAuthenticators],
        [
          {
            confirmed: record.confirmed,
            lastUsedStep: record.lastUsedStep,
            pendingSecret: record.pendingSecret,
            secret: record.secret,
            userId,
          },
        ],
        [
          {
            set: {
              confirmed: record.confirmed,
              lastUsedStep: sql`greatest(${mfaAuthenticators.lastUsedStep}, excluded.last_used_step)`,
              pendingSecret: record.pendingSecret,
              secret: record.secret,
            },
            target: mfaAuthenticators.userId,
          },
        ],
      );
    });
  });

  describe('claimTotpStep', () => {
    let userId: string;
    let step: number;

    beforeEach(() => {
      userId = faker.string.uuid();
      step = faker.number.int({ max: 100_000, min: 1 });
    });

    it('should fail when updating fails', async () => {
      db.update.set.where.returning.mockRejectedValue('update error');

      await expect(unit.claimTotpStep(userId, step)).rejects.toThrow('update error');
    });

    it('should return true when this call claimed the step', async () => {
      db.update.set.where.returning.mockResolvedValue([{ userId }]);

      const result = await unit.claimTotpStep(userId, step);

      expect(result).toBe(true);
      expect(db.update.set.where.returning).toHaveBeenChainCalledExactlyOnceWith(
        [mfaAuthenticators],
        [{ lastUsedStep: step }],
        [
          and(
            eq(mfaAuthenticators.userId, userId),
            or(isNull(mfaAuthenticators.lastUsedStep), lt(mfaAuthenticators.lastUsedStep, step)),
          ),
        ],
        [{ userId: mfaAuthenticators.userId }],
      );
    });

    it('should return false when the step was already claimed', async () => {
      db.update.set.where.returning.mockResolvedValue([]);

      const result = await unit.claimTotpStep(userId, step);

      expect(result).toBe(false);
    });
  });

  describe('saveRecoveryCodes', () => {
    let userId: string;
    let transaction: {
      mockImplementation: (
        implementation: (callback: (tx: ChainMock<Database>) => Promise<void>) => Promise<void>,
      ) => void;
      mockRejectedValue: (error: unknown) => void;
    };

    beforeEach(() => {
      userId = faker.string.uuid();
      transaction = db.transaction as unknown as typeof transaction;
    });

    it('should fail when the transaction fails', async () => {
      transaction.mockRejectedValue('transaction error');

      await expect(unit.saveRecoveryCodes(userId, [])).rejects.toThrow('transaction error');
    });

    it('should delete existing codes and insert deduplicated hashes', async () => {
      const hash = faker.string.uuid();
      const otherHash = faker.string.uuid();
      const hashes = [hash, hash, otherHash];

      transaction.mockImplementation((callback) => callback(db));
      db.delete.where.mockResolvedValue({} as QueryResult<never>);
      db.insert.values.mockResolvedValue({} as QueryResult<never>);

      await expect(unit.saveRecoveryCodes(userId, hashes)).resolves.not.toThrow();
      expect(db.delete.where).toHaveBeenChainCalledExactlyOnceWith(
        [mfaRecoveryCodes],
        [eq(mfaRecoveryCodes.userId, userId)],
      );
      expect(db.insert.values).toHaveBeenChainCalledExactlyOnceWith(
        [mfaRecoveryCodes],
        [
          [
            { codeHash: hash, userId },
            { codeHash: otherHash, userId },
          ],
        ],
      );
    });

    it('should only delete when there are no hashes', async () => {
      transaction.mockImplementation((callback) => callback(db));
      db.delete.where.mockResolvedValue({} as QueryResult<never>);

      await expect(unit.saveRecoveryCodes(userId, [])).resolves.not.toThrow();
      expect(db.delete.where).toHaveBeenChainCalledExactlyOnce();
      expect(db.insert.values).not.toHaveBeenChainCalled();
    });
  });

  describe('consumeRecoveryCode', () => {
    let userId: string;
    let hash: string;

    beforeEach(() => {
      userId = faker.string.uuid();
      hash = faker.string.uuid();
    });

    it('should fail when deletion fails', async () => {
      db.delete.where.returning.mockRejectedValue('delete error');

      await expect(unit.consumeRecoveryCode(userId, hash)).rejects.toThrow('delete error');
    });

    it('should return true when this call deleted the code', async () => {
      db.delete.where.returning.mockResolvedValue([{ userId }]);

      const result = await unit.consumeRecoveryCode(userId, hash);

      expect(result).toBe(true);
      expect(db.delete.where.returning).toHaveBeenChainCalledExactlyOnceWith(
        [mfaRecoveryCodes],
        [and(eq(mfaRecoveryCodes.userId, userId), eq(mfaRecoveryCodes.codeHash, hash))],
        [{ userId: mfaRecoveryCodes.userId }],
      );
    });

    it('should return false when the code was already consumed', async () => {
      db.delete.where.returning.mockResolvedValue([]);

      const result = await unit.consumeRecoveryCode(userId, hash);

      expect(result).toBe(false);
    });
  });

  describe('countRecoveryCodes', () => {
    let userId: string;

    beforeEach(() => {
      userId = faker.string.uuid();
    });

    it('should fail when counting fails', async () => {
      db.$count.mockRejectedValue('count error');

      await expect(unit.countRecoveryCodes(userId)).rejects.toThrow('count error');
    });

    it('should return the count for the user', async () => {
      const count = faker.number.int({ max: 20, min: 0 });

      db.$count.mockResolvedValue(count);

      const result = await unit.countRecoveryCodes(userId);

      expect(result).toBe(count);
      expect(db.$count).toHaveBeenChainCalledExactlyOnceWith([
        mfaRecoveryCodes,
        eq(mfaRecoveryCodes.userId, userId),
      ]);
    });
  });

  describe('recordMfaFailure', () => {
    let userId: string;
    let windowMs: number;
    let now: number;

    beforeEach(() => {
      userId = faker.string.uuid();
      windowMs = faker.number.int({ max: 60_000, min: 1_000 });
      now = faker.date.recent().getTime();
    });

    it('should fail when insertion fails', async () => {
      db.insert.values.mockRejectedValue('insert error');

      await expect(unit.recordMfaFailure(userId, windowMs, now)).rejects.toThrow('insert error');
      expect(db.$count).not.toHaveBeenChainCalled();
    });

    it('should fail when counting fails', async () => {
      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      db.$count.mockRejectedValue('count error');

      await expect(unit.recordMfaFailure(userId, windowMs, now)).rejects.toThrow('count error');
      expect(db.delete.where).not.toHaveBeenChainCalled();
    });

    it('should fail when pruning fails', async () => {
      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      db.$count.mockResolvedValue(1);
      db.delete.where.mockRejectedValue('delete error');

      await expect(unit.recordMfaFailure(userId, windowMs, now)).rejects.toThrow('delete error');
    });

    it('should record the failure, count the window, and prune old attempts', async () => {
      const count = faker.number.int({ max: 10, min: 1 });
      const cutoff = new Date(now - windowMs);

      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      db.$count.mockResolvedValue(count);
      db.delete.where.mockResolvedValue({} as QueryResult<never>);

      const result = await unit.recordMfaFailure(userId, windowMs, now);

      expect(result).toBe(count);
      expect(db.insert.values).toHaveBeenChainCalledExactlyOnceWith(
        [mfaFailures],
        [{ failedAt: new Date(now), userId }],
      );
      expect(db.$count).toHaveBeenChainCalledExactlyOnceWith([
        mfaFailures,
        and(eq(mfaFailures.userId, userId), gt(mfaFailures.failedAt, new Date(now - windowMs))),
      ]);
      expect(db.delete.where).toHaveBeenChainCalledExactlyOnceWith(
        [mfaFailures],
        [lte(mfaFailures.failedAt, cutoff)],
      );
    });
  });

  describe('countMfaFailures', () => {
    let userId: string;
    let windowMs: number;
    let now: number;

    beforeEach(() => {
      userId = faker.string.uuid();
      windowMs = faker.number.int({ max: 60_000, min: 1_000 });
      now = faker.date.recent().getTime();
    });

    it('should fail when counting fails', async () => {
      db.$count.mockRejectedValue('count error');

      await expect(unit.countMfaFailures(userId, windowMs, now)).rejects.toThrow('count error');
    });

    it('should return the failures within the window', async () => {
      const count = faker.number.int({ max: 10, min: 0 });

      db.$count.mockResolvedValue(count);

      const result = await unit.countMfaFailures(userId, windowMs, now);

      expect(result).toBe(count);
      expect(db.$count).toHaveBeenChainCalledExactlyOnceWith([
        mfaFailures,
        and(eq(mfaFailures.userId, userId), gt(mfaFailures.failedAt, new Date(now - windowMs))),
      ]);
    });
  });

  describe('clearMfaFailures', () => {
    let userId: string;

    beforeEach(() => {
      userId = faker.string.uuid();
    });

    it('should fail when deletion fails', async () => {
      db.delete.where.mockRejectedValue('delete error');

      await expect(unit.clearMfaFailures(userId)).rejects.toThrow('delete error');
    });

    it('should delete the user failures', async () => {
      db.delete.where.mockResolvedValue({} as QueryResult<never>);

      await expect(unit.clearMfaFailures(userId)).resolves.not.toThrow();
      expect(db.delete.where).toHaveBeenChainCalledExactlyOnceWith(
        [mfaFailures],
        [eq(mfaFailures.userId, userId)],
      );
    });
  });
});
