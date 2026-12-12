import type { Database } from '@hireline/database/schema';
import type { OidcTransaction } from '@nestjs/authentication';
import type { Mocked } from '@suites/unit';
import type { QueryResult } from 'pg';

import { faker } from '@faker-js/faker';
import { oidcLogins } from '@hireline/database/schema';
import { getDrizzleToken } from '@nestjs/drizzle';
import { TestBed } from '@suites/unit';
import { chainMock } from 'chain-mock';
import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import type { IStoreService } from '../interface';

import { AUTH_INJECT } from '../auth.enum';
import { OidcAuthStore } from './oidc.store';

describe('oidcAuthStore', () => {
  let unit: OidcAuthStore;
  let storeService: Mocked<IStoreService>;
  const db = chainMock<Database>();

  beforeAll(async () => {
    const testBed = await TestBed.solitary(OidcAuthStore)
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

  describe('saveOidcState', () => {
    let login: OidcTransaction;

    beforeEach(() => {
      login = {
        codeVerifier: faker.string.uuid(),
        createdAt: faker.date.recent(),
        expiresAt: faker.date.future(),
        nonce: faker.string.uuid(),
        provider: faker.lorem.word(),
        redirectTo: faker.internet.url(),
        state: faker.string.uuid(),
      };
    });

    it('should fail when insertion fails', async () => {
      db.insert.values.mockRejectedValue('insert error');

      await expect(unit.saveOidcState(login)).rejects.toThrow('insert error');
      expect(storeService.trim).not.toHaveBeenCalled();
    });

    it('should fail when trimming fails', async () => {
      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      storeService.trim.mockRejectedValue('trim error');

      await expect(unit.saveOidcState(login)).rejects.toThrow('trim error');
    });

    it('should save the state and trim the table', async () => {
      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      storeService.trim.mockResolvedValue();

      await expect(unit.saveOidcState(login)).resolves.not.toThrow();
      expect(db.insert.values).toHaveBeenChainCalledExactlyOnceWith(
        [oidcLogins],
        [{ ...login, linkSessionId: undefined, linkUserId: undefined }],
      );
      expect(storeService.trim).toHaveBeenCalledExactlyOnceWith(oidcLogins, login.createdAt);
    });

    it('should save the link fields of a link flow', async () => {
      const link = {
        sessionId: faker.string.uuid(),
        userId: faker.string.uuid(),
      };
      const linkedLogin: OidcTransaction = { ...login, link };

      db.insert.values.mockResolvedValue({} as QueryResult<never>);
      storeService.trim.mockResolvedValue();

      await expect(unit.saveOidcState(linkedLogin)).resolves.not.toThrow();
      expect(db.insert.values).toHaveBeenChainCalledExactlyOnceWith(
        [oidcLogins],
        [{ ...login, linkSessionId: link.sessionId, linkUserId: link.userId }],
      );
    });
  });

  describe('consumeOidcState', () => {
    let state: string;

    beforeEach(() => {
      state = faker.string.uuid();
    });

    it('should fail when deletion fails', async () => {
      db.delete.where.returning.mockRejectedValue('delete error');

      await expect(unit.consumeOidcState(state)).rejects.toThrow('delete error');
    });

    it('should return undefined when no state matches', async () => {
      db.delete.where.returning.mockResolvedValue([]);

      const result = await unit.consumeOidcState(state);

      expect(result).toBeUndefined();
      expect(db.delete.where.returning).toHaveBeenChainCalledExactlyOnceWith(
        [oidcLogins],
        [eq(oidcLogins.state, state)],
        [],
      );
    });

    it('should return the transaction without null columns', async () => {
      const login: OidcTransaction = {
        codeVerifier: faker.string.uuid(),
        createdAt: faker.date.recent(),
        expiresAt: faker.date.future(),
        provider: faker.lorem.word(),
        state,
      };
      const row: typeof oidcLogins.$inferSelect = {
        ...login,
        linkSessionId: null,
        linkUserId: null,
        nonce: null,
        redirectTo: null,
      };

      db.delete.where.returning.mockResolvedValue([row]);

      const result = await unit.consumeOidcState(state);

      expect(result).toEqual(login);
      expect(result).not.toHaveProperty('link');
      expect(result).not.toHaveProperty('nonce');
      expect(result).not.toHaveProperty('redirectTo');
    });

    it('should return the link of a link flow', async () => {
      const login: OidcTransaction = {
        codeVerifier: faker.string.uuid(),
        createdAt: faker.date.recent(),
        expiresAt: faker.date.future(),
        provider: faker.lorem.word(),
        state,
      };
      const link = {
        sessionId: faker.string.uuid(),
        userId: faker.string.uuid(),
      };
      const row: typeof oidcLogins.$inferSelect = {
        ...login,
        linkSessionId: link.sessionId,
        linkUserId: link.userId,
        nonce: null,
        redirectTo: null,
      };

      db.delete.where.returning.mockResolvedValue([row]);

      const result = await unit.consumeOidcState(state);

      expect(result).toEqual({ ...login, link });
      expect(result).not.toHaveProperty('linkSessionId');
      expect(result).not.toHaveProperty('linkUserId');
    });

    it('should omit a partial link', async () => {
      const login: OidcTransaction = {
        codeVerifier: faker.string.uuid(),
        createdAt: faker.date.recent(),
        expiresAt: faker.date.future(),
        provider: faker.lorem.word(),
        state,
      };
      const row: typeof oidcLogins.$inferSelect = {
        ...login,
        linkSessionId: null,
        linkUserId: faker.string.uuid(),
        nonce: null,
        redirectTo: null,
      };

      db.delete.where.returning.mockResolvedValue([row]);

      const result = await unit.consumeOidcState(state);

      expect(result).toEqual(login);
      expect(result).not.toHaveProperty('link');
    });
  });
});
