import type * as SwaggerModule from '@nestjs/swagger';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiAuth } from './api-auth.decorator';

const createMock = vi.hoisted(() => () => {
  const applied = vi.fn<() => void>();

  return { applied, decorator: vi.fn<(...args: unknown[]) => () => void>(() => applied) };
});

const mocks = vi.hoisted(() => ({
  apiBearerAuth: createMock(),
  apiCookieAuth: createMock(),
}));

vi.mock('@nestjs/swagger', async (importOriginal) => {
  const actual = await importOriginal<typeof SwaggerModule>();

  return {
    ...actual,
    ApiBearerAuth: mocks.apiBearerAuth.decorator,
    ApiCookieAuth: mocks.apiCookieAuth.decorator,
  };
});

describe('apiAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should register bearer and cookie auth schemes', () => {
    ApiAuth();

    expect(mocks.apiBearerAuth.decorator).toHaveBeenCalledWith();
    expect(mocks.apiCookieAuth.decorator).toHaveBeenCalledWith();
  });

  it('should apply both returned decorators to the target', () => {
    class Target {
      run(): void {}
    }

    ApiAuth()(Target);

    expect(mocks.apiBearerAuth.applied).toHaveBeenCalledWith(Target);
    expect(mocks.apiCookieAuth.applied).toHaveBeenCalledWith(Target);
  });
});
