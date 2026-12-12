import type { IssuedSession } from '@nestjs/authentication';
import type { Mocked } from '@suites/unit';

import { faker } from '@faker-js/faker';
import { MagicLinkService } from '@nestjs/authentication';
import { UnauthorizedException } from '@nestjs/common';
import { TestBed } from '@suites/unit';
import { beforeAll, describe, expect } from 'vitest';

import type { MagicLinkRequestDto, MagicLinkTokenDto } from '../dto';

import { MagicLinkController } from './magic-link.controller';

describe('MagicLinkController', () => {
  let unit: MagicLinkController;
  let magicLinkService: Mocked<MagicLinkService>;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(MagicLinkController).compile();

    unit = testBed.unit;
    magicLinkService = testBed.unitRef.get(MagicLinkService);
  });

  describe('request', () => {
    let body: MagicLinkRequestDto;

    beforeAll(() => {
      body = { email: faker.internet.email(), redirectTo: faker.internet.url() };
    });

    it('should fail when redirect service fails', async () => {
      magicLinkService.create.mockRejectedValue('redirect error');

      await expect(unit.request(body)).rejects.toThrow('redirect error');
    });

    it('should succeed when service succeeds', async () => {
      magicLinkService.create.mockResolvedValue({ expiresAt: faker.date.future() });

      await expect(unit.request(body)).resolves.not.toThrow();
      expect(magicLinkService.create).toHaveBeenCalledWith(body.email, {
        redirectTo: body.redirectTo,
      });
    });
  });

  describe('consume', () => {
    let body: MagicLinkTokenDto;

    beforeAll(() => {
      body = { token: faker.string.uuid() };
    });

    it('should fail when service fails to consume', async () => {
      magicLinkService.consume.mockRejectedValue('consume error');

      await expect(unit.consume(body)).rejects.toThrow('consume error');
    });

    it('should throw unauthorized when result nullish', async () => {
      magicLinkService.consume.mockResolvedValue(null);

      await expect(unit.consume(body)).rejects.toThrow(UnauthorizedException);
    });

    it('should return correct response when service returns correct body with redirectTo', async () => {
      const consumeResponse = {
        redirectTo: faker.internet.url(),
        session: { mfa: 'pending' },
      } as IssuedSession & { redirectTo?: string };

      magicLinkService.consume.mockResolvedValue(consumeResponse);

      const result = await unit.consume(body);

      expect(result).toEqual({ mfaRequired: true, redirectTo: consumeResponse.redirectTo });
    });

    it('should return correct response when service returns correct body with empty dash for redirectTo', async () => {
      const consumeResponse = {
        session: { mfa: 'verified' },
      } as IssuedSession & { redirectTo?: string };

      magicLinkService.consume.mockResolvedValue(consumeResponse);

      const result = await unit.consume(body);

      expect(result).toEqual({ mfaRequired: false, redirectTo: '/' });
    });
  });
});
