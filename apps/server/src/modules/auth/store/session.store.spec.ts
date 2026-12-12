import type { Database } from '@hireline/database/schema';
import type { SessionRecord } from '@nestjs/authentication';
import type { QueryResult } from 'pg';

import { faker } from '@faker-js/faker';
import { sessions } from '@hireline/database/schema';
import { getDrizzleToken } from '@nestjs/drizzle';
import { TestBed } from '@suites/unit';
import { chainMock } from 'chain-mock';
import { and, eq, lt, lte } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import { SessionAuthStore } from './session.store';

const sessionRecord = (): SessionRecord => ({
  createdAt: faker.date.recent(),
  expiresAt: faker.date.future(),
  id: faker.string.uuid(),
  lastActiveAt: faker.date.recent(),
  userId: faker.string.uuid(),
});

describe('sessionAuthStore', () => {
  let unit: SessionAuthStore;
  const db = chainMock<Database>();

  beforeAll(async () => {
    const testBed = await TestBed.solitary(SessionAuthStore)
      .mock(getDrizzleToken())
      .final(db)
      .compile();

    unit = testBed.unit;
  });

  beforeEach(() => db.mockReset());

  describe('createSession', () => {
    let record: SessionRecord;

    beforeEach(() => {
      record = sessionRecord();
    });

    it('should fail when insertion fails', async () => {
      db.insert.values.mockRejectedValue('insert error');

      await expect(unit.createSession(record)).rejects.toThrow('insert error');
      expect(db.delete.where).not.toHaveBeenChainCalled();
    });

    it('should fail when pruning fails', async () => {
      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      db.delete.where.mockRejectedValue('delete error');

      await expect(unit.createSession(record)).rejects.toThrow('delete error');
    });

    it('should save the session and prune expired sessions', async () => {
      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      db.delete.where.mockResolvedValue({} as QueryResult<never>);

      await expect(unit.createSession(record)).resolves.not.toThrow();
      expect(db.insert.values).toHaveBeenChainCalledExactlyOnceWith([sessions], [record]);
      expect(db.delete.where).toHaveBeenChainCalledExactlyOnceWith(
        [sessions],
        [lte(sessions.expiresAt, record.createdAt)],
      );
    });
  });

  describe('touchSession', () => {
    let id: string;
    let lastActiveAt: Date;

    beforeEach(() => {
      id = faker.string.uuid();
      lastActiveAt = faker.date.recent();
    });

    it('should fail when updating fails', async () => {
      db.update.set.where.mockRejectedValue('update error');

      await expect(unit.touchSession(id, lastActiveAt)).rejects.toThrow('update error');
    });

    it('should move lastActiveAt forward only', async () => {
      db.update.set.where.mockResolvedValue({} as QueryResult<never>);

      await expect(unit.touchSession(id, lastActiveAt)).resolves.not.toThrow();
      expect(db.update.set.where).toHaveBeenChainCalledExactlyOnceWith(
        [sessions],
        [{ lastActiveAt }],
        [and(eq(sessions.id, id), lt(sessions.lastActiveAt, lastActiveAt))],
      );
    });
  });

  describe('deleteSession', () => {
    let id: string;

    beforeEach(() => {
      id = faker.string.uuid();
    });

    it('should fail when deletion fails', async () => {
      db.delete.where.returning.mockRejectedValue('delete error');

      await expect(unit.deleteSession(id)).rejects.toThrow('delete error');
    });

    it('should return true when this call deleted the session', async () => {
      db.delete.where.returning.mockResolvedValue([{ id }]);

      const result = await unit.deleteSession(id);

      expect(result).toBe(true);
      expect(db.delete.where.returning).toHaveBeenChainCalledExactlyOnceWith(
        [sessions],
        [eq(sessions.id, id)],
        [{ id: sessions.id }],
      );
    });

    it('should return false when the session was already gone', async () => {
      db.delete.where.returning.mockResolvedValue([]);

      const result = await unit.deleteSession(id);

      expect(result).toBe(false);
    });
  });

  describe('listUserSessions', () => {
    let userId: string;

    beforeEach(() => {
      userId = faker.string.uuid();
    });

    it('should fail when selection fails', async () => {
      db.select.from.where.mockRejectedValue('select error');

      await expect(unit.listUserSessions(userId)).rejects.toThrow('select error');
    });

    it('should return an empty list when the user has no sessions', async () => {
      db.select.from.where.mockResolvedValue([]);

      const result = await unit.listUserSessions(userId);

      expect(result).toEqual([]);
      expect(db.select.from.where).toHaveBeenChainCalledExactlyOnceWith(
        [],
        [sessions],
        [eq(sessions.userId, userId)],
      );
    });

    it('should return sessions without null columns in query order', async () => {
      const first: SessionRecord = { ...sessionRecord(), userId };
      const second: SessionRecord = { ...sessionRecord(), userId };
      const rows: (typeof sessions.$inferSelect)[] = [
        { ...first, metadata: null, mfa: null },
        { ...second, metadata: null, mfa: null },
      ];

      db.select.from.where.mockResolvedValue(rows);

      const result = await unit.listUserSessions(userId);

      expect(result).toEqual([first, second]);
      expect(result[0]).not.toHaveProperty('metadata');
      expect(result[0]).not.toHaveProperty('mfa');
    });
  });

  describe('deleteUserSessions', () => {
    let userId: string;

    beforeEach(() => {
      userId = faker.string.uuid();
    });

    it('should fail when deletion fails', async () => {
      db.delete.where.mockRejectedValue('delete error');

      await expect(unit.deleteUserSessions(userId)).rejects.toThrow('delete error');
    });

    it('should delete every session of the user', async () => {
      db.delete.where.mockResolvedValue({} as QueryResult<never>);

      await expect(unit.deleteUserSessions(userId)).resolves.not.toThrow();
      expect(db.delete.where).toHaveBeenChainCalledExactlyOnceWith(
        [sessions],
        [eq(sessions.userId, userId)],
      );
    });
  });

  describe('getSession', () => {
    let id: string;

    beforeEach(() => {
      id = faker.string.uuid();
    });

    it('should fail when selection fails', async () => {
      db.select.from.where.mockRejectedValue('select error');

      await expect(unit.getSession(id)).rejects.toThrow('select error');
    });

    it('should return undefined when the session does not exist', async () => {
      db.select.from.where.mockResolvedValue([]);

      const result = await unit.getSession(id);

      expect(result).toBeUndefined();
      expect(db.select.from.where).toHaveBeenChainCalledExactlyOnceWith(
        [],
        [sessions],
        [eq(sessions.id, id)],
      );
    });

    it('should return the session without null columns', async () => {
      const record: SessionRecord = { ...sessionRecord(), id };
      const row: typeof sessions.$inferSelect = {
        ...record,
        metadata: null,
        mfa: null,
      };

      db.select.from.where.mockResolvedValue([row]);

      const result = await unit.getSession(id);

      expect(result).toEqual(record);
      expect(result).not.toHaveProperty('metadata');
      expect(result).not.toHaveProperty('mfa');
    });
  });
});
