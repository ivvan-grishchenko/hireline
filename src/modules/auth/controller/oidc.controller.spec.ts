import type { Mocked } from '@suites/unit';

import { faker } from '@faker-js/faker';
import { OidcService } from '@nestjs/authentication';
import { TestBed } from '@suites/unit';
import { beforeAll, describe, expect } from 'vitest';

import { OidcController } from './oidc.controller';

describe('oidcController', () => {
  let unit: OidcController;
  let oidcService: Mocked<OidcService>;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(OidcController).compile();

    unit = testBed.unit;
    oidcService = testBed.unitRef.get(OidcService);
  });

  describe('login', () => {
    let provider: string;
    let redirectTo: string;
    let link: string;

    beforeAll(() => {
      provider = faker.string.alphanumeric();
      redirectTo = faker.internet.url();
      link = faker.internet.url();
    });

    it('should fail when service fails', async () => {
      oidcService.start.mockRejectedValue('start error');

      await expect(unit.login(provider, redirectTo, link)).rejects.toThrow('start error');
    });

    it('should return correct response when service succeeds', async () => {
      const oidcResponse = { cookies: [faker.internet.jwt()], url: faker.internet.url() };

      oidcService.start.mockResolvedValue(oidcResponse);

      const response = await unit.login(provider, redirectTo, link);

      expect(response).toEqual(oidcResponse);
      expect(oidcService.start).toHaveBeenCalledWith(provider, { link: false, redirectTo });
    });
  });

  describe('callback', () => {
    let provider: string;
    let query: Record<string, string>;

    beforeAll(() => {
      provider = faker.string.alphanumeric();
      query = Object.fromEntries(
        faker.helpers.multiple(() => [faker.lorem.word(), faker.lorem.word()] as const, {
          count: 2,
        }),
      );
    });

    it('should fail if service fails', async () => {
      oidcService.finish.mockRejectedValue('finish error');

      await expect(unit.callback(provider, query)).rejects.toThrow('finish error');
    });

    it('should return correct response when service succeeds', async () => {
      const oidcResponse = { cookies: [faker.internet.jwt()], url: faker.internet.url() };

      oidcService.finish.mockResolvedValue(oidcResponse);

      const response = await unit.callback(provider, query);

      expect(response).toEqual(oidcResponse);
      expect(oidcService.finish).toHaveBeenCalledWith(provider, query);
    });
  });
});
