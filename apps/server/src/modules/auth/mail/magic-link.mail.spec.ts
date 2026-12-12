import type { MagicLink } from '@nestjs/authentication';

import { faker } from '@faker-js/faker';
import { TestBed } from '@suites/unit';
import { beforeAll, beforeEach, describe, expect } from 'vitest';

import { MagicLinkMail } from './magic-link.mail';

describe('magicLinkMail', () => {
  let unit: MagicLinkMail;

  beforeAll(async () => {
    const testBed = await TestBed.solitary(MagicLinkMail).compile();

    unit = testBed.unit;
  });

  describe('render', () => {
    let link: MagicLink;

    beforeEach(() => {
      link = { url: faker.internet.url() } as MagicLink;
    });

    it('should render correct mail', () => {
      const response = unit.render(link);

      expect(response).toEqual({
        context: { url: link.url },
        subject: 'Your sign-in link',
        template: 'magic-link',
      });
    });
  });
});
