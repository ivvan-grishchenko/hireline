import type { Database } from '@hireline/database/schema';
import type { QueryResult } from 'pg';

import { faker } from '@faker-js/faker';
import { emailTokens, magicLinks, oidcLogins } from '@hireline/database/schema';
import { getDrizzleToken } from '@nestjs/drizzle';
import { TestBed } from '@suites/unit';
import { chainMock } from 'chain-mock';
import { desc, lte } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import { StoreService } from './store.service';

type Tables = typeof magicLinks | typeof oidcLogins | typeof emailTokens;

describe('storeService', () => {
  let unit: StoreService;
  const db = chainMock<Database>();

  beforeAll(async () => {
    const testBed = await TestBed.solitary(StoreService)
      .mock(getDrizzleToken())
      .final(db)
      .compile();

    unit = testBed.unit;
  });

  beforeEach(() => db.mockReset());

  describe('trim', () => {
    let table: Tables;
    let now: Date;

    beforeEach(() => {
      table = faker.helpers.arrayElement([magicLinks, oidcLogins, emailTokens]);
      now = faker.date.recent();
    });

    it('should fail when deletion fails', async () => {
      db.delete.where.mockRejectedValue('delete error');

      await expect(unit.trim(table, now)).rejects.toThrow('delete error');
    });

    it('should fail when selection fails', async () => {
      db.delete.where.mockResolvedValue({} as QueryResult<never>);
      db.select.from.orderBy.limit.offset.mockRejectedValue('select error');

      await expect(unit.trim(table, now)).rejects.toThrow('select error');
      expect(db.delete.where).toHaveBeenChainCalledWith([table], [lte(table.expiresAt, now)]);
    });

    it('should not delete anything when no cutoff', async () => {
      db.delete.where.mockResolvedValue({} as QueryResult<never>);
      db.select.from.orderBy.limit.offset.mockResolvedValue([]);

      await expect(unit.trim(table, now)).resolves.not.toThrow();
      expect(db.delete.where).toHaveBeenChainCalledTimes(1);
    });

    it('should execute additional deletion when cutoff found', async () => {
      const cutoff = { expiresAt: faker.date.recent() };

      db.delete.where.mockResolvedValueOnce({} as QueryResult<never>);
      db.select.from.orderBy.limit.offset.mockResolvedValue([cutoff]);
      db.delete.where.mockResolvedValueOnce({} as QueryResult<never>);

      await expect(unit.trim(table, now)).resolves.not.toThrow();
      expect(db.delete.where).toHaveBeenChainCalledWith([table], [lte(table.expiresAt, now)]);
      expect(db.select.from.orderBy.limit.offset).toHaveBeenChainCalledExactlyOnceWith(
        [{ expiresAt: table.expiresAt }],
        [table],
        [desc(table.expiresAt)],
        [1],
        [100_000],
      );
      expect(db.delete.where).toHaveBeenChainCalledWith(
        [table],
        [lte(table.expiresAt, cutoff.expiresAt)],
      );
      expect(db.delete.where).toHaveBeenChainCalledTimes(2);
    });
  });
});
