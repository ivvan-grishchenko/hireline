import type { Database } from '@hireline/database/schema';
import type { MagicLinkRecord } from '@nestjs/authentication';
import type { Mocked } from '@suites/unit';
import type { QueryResult } from 'pg';

import { faker } from '@faker-js/faker';
import { magicLinks } from '@hireline/database/schema';
import { getDrizzleToken } from '@nestjs/drizzle';
import { TestBed } from '@suites/unit';
import { chainMock } from 'chain-mock';
import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import type { IStoreService } from '../interface';

import { AUTH_INJECT } from '../auth.enum';
import { MagicLinkAuthStore } from './magic-link.store';

describe('magicLinkAuthStore', () => {
  let unit: MagicLinkAuthStore;
  let storeService: Mocked<IStoreService>;
  const db = chainMock<Database>();

  beforeAll(async () => {
    const testBed = await TestBed.solitary(MagicLinkAuthStore)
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

  describe('saveMagicLink', () => {
    let record: MagicLinkRecord;

    beforeEach(() => {
      record = {
        createdAt: faker.date.recent(),
        email: faker.internet.email(),
        expiresAt: faker.date.future(),
        id: faker.string.uuid(),
      };
    });

    it('should fail when insertion fails', async () => {
      db.insert.values.mockRejectedValue('insert error');

      await expect(unit.saveMagicLink(record)).rejects.toThrow('insert error');
      expect(storeService.trim).not.toHaveBeenCalled();
    });

    it('should fail when trimming fails', async () => {
      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      storeService.trim.mockRejectedValue('trim error');

      await expect(unit.saveMagicLink(record)).rejects.toThrow('trim error');
    });

    it('should save the link and trim the table', async () => {
      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      storeService.trim.mockResolvedValue();

      await expect(unit.saveMagicLink(record)).resolves.not.toThrow();
      expect(db.insert.values).toHaveBeenChainCalledExactlyOnceWith([magicLinks], [record]);
      expect(storeService.trim).toHaveBeenCalledExactlyOnceWith(magicLinks, record.createdAt);
    });
  });

  describe('consumeMagicLink', () => {
    let id: string;

    beforeEach(() => {
      id = faker.string.uuid();
    });

    it('should fail when deletion fails', async () => {
      db.delete.where.returning.mockRejectedValue('delete error');

      await expect(unit.consumeMagicLink(id)).rejects.toThrow('delete error');
    });

    it('should return undefined when no link matches', async () => {
      db.delete.where.returning.mockResolvedValue([]);

      const result = await unit.consumeMagicLink(id);

      expect(result).toBeUndefined();
      expect(db.delete.where.returning).toHaveBeenChainCalledExactlyOnceWith(
        [magicLinks],
        [eq(magicLinks.id, id)],
        [],
      );
    });

    it('should return the consumed link without null columns', async () => {
      const record: MagicLinkRecord = {
        createdAt: faker.date.recent(),
        email: faker.internet.email(),
        expiresAt: faker.date.future(),
        id,
      };
      const row: typeof magicLinks.$inferSelect = { ...record, redirectTo: null };

      db.delete.where.returning.mockResolvedValue([row]);

      const result = await unit.consumeMagicLink(id);

      expect(result).toEqual(record);
      expect(result).not.toHaveProperty('redirectTo');
    });
  });
});
