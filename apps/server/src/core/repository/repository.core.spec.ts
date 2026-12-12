import type { Database } from '@hireline/database/schema';
import type { SQL } from 'drizzle-orm';
import type { Mock } from 'vitest';

import { users } from '@hireline/database/schema';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { FindFirstArgs, FindManyArgs } from './repository.type';

import { RepositoryCore } from './repository.core';

class TestRepository extends RepositoryCore<typeof users, 'users'> {
  constructor(db: Database) {
    super(db, users, 'users');
  }
}

type AnyMock = Mock<(...args: unknown[]) => unknown>;

type MockDb = {
  db: Database;
  countMock: AnyMock;
  deleteMock: AnyMock;
  deleteWhere: AnyMock;
  findFirst: AnyMock;
  findMany: AnyMock;
  insertMock: AnyMock;
  insertReturning: AnyMock;
  insertValues: AnyMock;
  updateMock: AnyMock;
  updateReturning: AnyMock;
  updateSet: AnyMock;
  updateWhere: AnyMock;
};

const sentinelSql = (): SQL => ({ marker: 'sql' }) as unknown as SQL;

const createMockDb = (): MockDb => {
  const countMock = vi.fn<(...args: unknown[]) => unknown>(async () => 0);

  const insertReturning = vi.fn<(...args: unknown[]) => unknown>();
  const insertValues = vi.fn<(...args: unknown[]) => unknown>(() => ({
    returning: insertReturning,
  }));
  const insertMock = vi.fn<(...args: unknown[]) => unknown>(() => ({ values: insertValues }));

  const deleteWhere = vi.fn<(...args: unknown[]) => unknown>(async () => undefined);
  const deleteMock = vi.fn<(...args: unknown[]) => unknown>(() => ({ where: deleteWhere }));

  const updateReturning = vi.fn<(...args: unknown[]) => unknown>();
  const updateWhere = vi.fn<(...args: unknown[]) => unknown>(() => ({
    returning: updateReturning,
  }));
  const updateSet = vi.fn<(...args: unknown[]) => unknown>(() => ({ where: updateWhere }));
  const updateMock = vi.fn<(...args: unknown[]) => unknown>(() => ({ set: updateSet }));

  const findFirst = vi.fn<(...args: unknown[]) => unknown>();
  const findMany = vi.fn<(...args: unknown[]) => unknown>();

  const db = {
    $count: countMock,
    delete: deleteMock,
    insert: insertMock,
    query: { users: { findFirst, findMany } },
    update: updateMock,
  } as unknown as Database;

  return {
    countMock,
    db,
    deleteMock,
    deleteWhere,
    findFirst,
    findMany,
    insertMock,
    insertReturning,
    insertValues,
    updateMock,
    updateReturning,
    updateSet,
    updateWhere,
  };
};

describe('repositoryCore', () => {
  let unit: TestRepository;
  let mocks: MockDb;

  beforeEach(() => {
    mocks = createMockDb();
    unit = new TestRepository(mocks.db);
  });

  describe('count', () => {
    it('passes table and where to $count and returns count', async () => {
      const where = sentinelSql();
      mocks.countMock.mockResolvedValue(7);

      await expect(unit.count(where)).resolves.toBe(7);
      expect(mocks.countMock).toHaveBeenCalledWith(users, where);
    });

    it('works without where', async () => {
      mocks.countMock.mockResolvedValue(3);

      await expect(unit.count()).resolves.toBe(3);
      expect(mocks.countMock).toHaveBeenCalledWith(users, undefined);
    });
  });

  describe('create', () => {
    it('inserts data and returns first row', async () => {
      const data = { email: 'user@example.com' };
      const row = { email: data.email, id: 'id-1' };
      mocks.insertReturning.mockResolvedValue([row, { id: 'other' }]);

      await expect(unit.create(data)).resolves.toEqual(row);
      expect(mocks.insertMock).toHaveBeenCalledWith(users);
      expect(mocks.insertValues).toHaveBeenCalledTimes(1);
      expect(mocks.insertValues).toHaveBeenCalledWith(data);
      expect(mocks.insertReturning).toHaveBeenCalledTimes(1);
    });

    it('throws when insert returns no row', async () => {
      mocks.insertReturning.mockResolvedValue([]);

      await expect(unit.create({ email: 'user@example.com' })).rejects.toThrow(
        'Insert into "users" returned no row',
      );
    });
  });

  describe('delete', () => {
    it('deletes from table with where', async () => {
      const where = sentinelSql();

      await expect(unit.delete(where)).resolves.toBeUndefined();
      expect(mocks.deleteMock).toHaveBeenCalledWith(users);
      expect(mocks.deleteWhere).toHaveBeenCalledWith(where);
    });

    it('passes undefined when no where', async () => {
      await expect(unit.delete()).resolves.toBeUndefined();
      expect(mocks.deleteMock).toHaveBeenCalledWith(users);
      expect(mocks.deleteWhere).toHaveBeenCalledWith(undefined);
    });
  });

  describe('findFirst', () => {
    it('calls findFirst on model named by constructor and passes args', async () => {
      const args = { where: sentinelSql() } as unknown as FindFirstArgs<'users'>;
      const row = { email: 'user@example.com', id: 'id-1' };
      mocks.findFirst.mockResolvedValue(row);

      await expect(unit.findFirst(args)).resolves.toEqual(row);
      expect(mocks.findFirst).toHaveBeenCalledWith(args);
    });

    it('works without args', async () => {
      mocks.findFirst.mockResolvedValue(undefined);

      await expect(unit.findFirst()).resolves.toBeNull();
      expect(mocks.findFirst).toHaveBeenCalledWith(undefined);
    });

    it('returns null when findFirst resolves undefined', async () => {
      mocks.findFirst.mockResolvedValue(undefined);

      await expect(unit.findFirst({})).resolves.toBeNull();
    });

    it('returns null when findFirst resolves null', async () => {
      mocks.findFirst.mockResolvedValue(null);

      await expect(unit.findFirst({})).resolves.toBeNull();
    });
  });

  describe('findMany', () => {
    it('calls findMany on model named by constructor and passes args', async () => {
      const args = { where: sentinelSql() } as unknown as FindManyArgs<'users'>;
      const rows = [{ email: 'user@example.com', id: 'id-1' }];
      mocks.findMany.mockResolvedValue(rows);

      await expect(unit.findMany(args)).resolves.toEqual(rows);
      expect(mocks.findMany).toHaveBeenCalledWith(args);
    });

    it('works without args', async () => {
      mocks.findMany.mockResolvedValue([]);

      await expect(unit.findMany()).resolves.toEqual([]);
      expect(mocks.findMany).toHaveBeenCalledWith(undefined);
    });
  });

  describe('update', () => {
    it('updates table with set/where, returns rows', async () => {
      const where = sentinelSql();
      const data = { name: 'New Name' };
      const rows = [{ email: 'user@example.com', id: 'id-1', name: 'New Name' }];
      mocks.updateReturning.mockResolvedValue(rows);

      await expect(unit.update(where, data)).resolves.toEqual(rows);
      expect(mocks.updateMock).toHaveBeenCalledWith(users);
      expect(mocks.updateSet).toHaveBeenCalledWith(data);
      expect(mocks.updateWhere).toHaveBeenCalledWith(where);
      expect(mocks.updateReturning).toHaveBeenCalledTimes(1);
    });

    it('passes where through exactly as given', async () => {
      const where = sentinelSql();
      mocks.updateReturning.mockResolvedValue([]);

      await unit.update(where, { name: 'X' });

      expect(mocks.updateWhere).toHaveBeenCalledWith(where);
    });
  });
});
