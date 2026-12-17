import type { ArgumentMetadata } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppConfig } from '@config/app.config';
import { AllExceptionFilter } from '@filter/all-exception.filter';
import { TracingInterceptor } from '@interceptor/tracing.interceptor';
import {
  HttpStatus,
  StandardSchemaSerializerInterceptor,
  StandardSchemaValidationPipe,
  UnprocessableEntityException,
} from '@nestjs/common';
import { HttpAdapterHost, Reflector } from '@nestjs/core';
import { Logger } from 'pino-nestjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { configureApp } from './configure-app';

const APP_URL = 'http://localhost:3000';
const WEB_URL = 'http://localhost:4200';

type TestPipe = { transform: (value: unknown, metadata: ArgumentMetadata) => Promise<unknown> };

const createMock = () => vi.fn<(...args: unknown[]) => void>();

const createApp = (appEnv: string) => {
  const logger = { log: createMock() };
  const httpAdapterHost = { httpAdapter: {} };
  const reflector = new Reflector();

  const app = {
    enableCors: createMock(),
    enableCsrfProtection: createMock(),
    enableShutdownHooks: createMock(),
    get: vi.fn<(token: unknown) => unknown>((token) => {
      if (token === HttpAdapterHost) return httpAdapterHost;
      if (token === Reflector) return reflector;
      if (token === AppConfig.KEY) return { appEnv, appUrl: APP_URL, webUrl: WEB_URL };
      if (token === Logger) return logger;

      throw new Error('unexpected token');
    }),
    set: createMock(),
    useBodyParser: createMock(),
    useGlobalFilters: createMock(),
    useGlobalInterceptors: createMock(),
    useGlobalPipes: createMock(),
    useLogger: createMock(),
    useSecurityHeaders: createMock(),
  };

  return { app: app as unknown as NestExpressApplication, logger, mocks: app, reflector };
};

const getPipe = (mocks: ReturnType<typeof createApp>['mocks']): TestPipe => {
  const pipe: unknown = mocks.useGlobalPipes.mock.calls.at(0)?.[0];

  if (!pipe || typeof pipe !== 'object' || !('transform' in pipe)) {
    throw new Error('no pipe registered');
  }

  return pipe as TestPipe;
};

describe('configureApp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should wire up parsers, proxy, cors and csrf', () => {
    const { app, logger, mocks } = createApp('development');

    expect(configureApp(app)).toBe(app);

    expect(mocks.useBodyParser).toHaveBeenCalledWith('json', { limit: '10mb' });
    expect(mocks.useBodyParser).toHaveBeenCalledWith('urlencoded', {
      extended: true,
      limit: '10mb',
    });
    expect(mocks.set).toHaveBeenCalledWith('query parser', 'extended');
    expect(mocks.set).toHaveBeenCalledWith('trust proxy', 'loopback');
    expect(mocks.useLogger).toHaveBeenCalledWith(logger);
    expect(mocks.enableShutdownHooks).toHaveBeenCalledTimes(1);
    expect(mocks.enableCors).toHaveBeenCalledWith({
      credentials: true,
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
      origin: [APP_URL, WEB_URL],
    });
    expect(mocks.enableCsrfProtection).toHaveBeenCalledWith({
      trustedOrigins: [APP_URL, WEB_URL],
    });
  });

  it('should use permissive script-src outside production', () => {
    const { app, mocks } = createApp('development');

    configureApp(app);

    expect(mocks.useSecurityHeaders).toHaveBeenCalledWith({
      contentSecurityPolicy: {
        directives: { scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'] },
      },
    });
  });

  it('should use the default security headers in production', () => {
    const { app, mocks } = createApp('production');

    configureApp(app);

    expect(mocks.useSecurityHeaders).toHaveBeenCalledWith({ contentSecurityPolicy: true });
  });

  it('should skip the logger and shutdown hooks when disabled', () => {
    const { app, mocks } = createApp('development');

    configureApp(app, { logger: false, shutdownHooks: false });

    expect(mocks.useLogger).not.toHaveBeenCalled();
    expect(mocks.enableShutdownHooks).not.toHaveBeenCalled();
  });

  it('should skip only the logger when shutdown hooks stay enabled', () => {
    const { app, mocks } = createApp('development');

    configureApp(app, { logger: false, shutdownHooks: true });

    expect(mocks.useLogger).not.toHaveBeenCalled();
    expect(mocks.enableShutdownHooks).toHaveBeenCalledTimes(1);
  });

  it('should skip only the shutdown hooks when the logger stays enabled', () => {
    const { app, logger, mocks } = createApp('development');

    configureApp(app, { logger: true, shutdownHooks: false });

    expect(mocks.useLogger).toHaveBeenCalledWith(logger);
    expect(mocks.enableShutdownHooks).not.toHaveBeenCalled();
  });

  it('should register the serializer, tracing interceptor and exception filter', () => {
    const { app, mocks, reflector } = createApp('development');

    configureApp(app);

    const interceptors = mocks.useGlobalInterceptors.mock.calls.at(0) as unknown[];

    expect(interceptors).toHaveLength(2);
    expect(interceptors.at(0)).toBeInstanceOf(StandardSchemaSerializerInterceptor);
    expect(interceptors.at(1)).toBeInstanceOf(TracingInterceptor);

    const filters = mocks.useGlobalFilters.mock.calls.at(0) as unknown[];

    expect(filters).toHaveLength(1);
    expect(filters.at(0)).toBeInstanceOf(AllExceptionFilter);
    expect(reflector).toBeInstanceOf(Reflector);
    expect(mocks.useGlobalPipes.mock.calls.at(0)?.[0]).toBeInstanceOf(StandardSchemaValidationPipe);
  });

  it('should map validation issues to an unprocessable entity exception with joined paths', async () => {
    const { app, mocks } = createApp('development');

    configureApp(app);
    expect(mocks.useGlobalPipes).toHaveBeenCalledTimes(1);

    const pipe = getPipe(mocks);
    const schema = z.object({ email: z.email(), profile: z.object({ age: z.number() }) });
    const metadata = {
      data: 'body',
      metatype: undefined,
      schema,
      type: 'body',
    } as unknown as ArgumentMetadata;

    const error: unknown = await pipe
      .transform({ email: 'not-an-email', profile: { age: 'old' } }, metadata)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(UnprocessableEntityException);
    const exception = error as UnprocessableEntityException;

    expect(exception.getStatus()).toBe(HttpStatus.UNPROCESSABLE_ENTITY);

    const response = exception.getResponse() as {
      errors: { message: string; path: string }[];
      message: string;
    };

    expect(response.message).toBe('Validation failed');
    expect(response.errors.map((entry) => entry.path)).toEqual(['email', 'profile.age']);
    expect(response.errors.every((entry) => typeof entry.message === 'string')).toBe(true);
  });

  it('should pass valid values through the validation pipe', async () => {
    const { app, mocks } = createApp('development');

    configureApp(app);

    const pipe = getPipe(mocks);
    const schema = z.object({ email: z.email() });
    const metadata = {
      data: 'body',
      metatype: undefined,
      schema,
      type: 'body',
    } as unknown as ArgumentMetadata;

    await expect(pipe.transform({ email: 'a@b.com' }, metadata)).resolves.toEqual({
      email: 'a@b.com',
    });
  });

  it('should join string path segments from custom standard schemas', async () => {
    const { app, mocks } = createApp('development');

    configureApp(app);

    const pipe = getPipe(mocks);
    const schema = {
      '~standard': {
        validate: () => ({
          issues: [{ message: 'bad age', path: ['profile', { key: 'age' }] }],
        }),
        vendor: 'test',
        version: 1,
      },
    };
    const metadata = {
      data: 'body',
      metatype: undefined,
      schema,
      type: 'body',
    } as unknown as ArgumentMetadata;

    const error: unknown = await pipe.transform({}, metadata).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(UnprocessableEntityException);

    const response = (error as UnprocessableEntityException).getResponse() as {
      errors: { message: string; path: string }[];
    };

    expect(response.errors).toEqual([{ message: 'bad age', path: 'profile.age' }]);
  });
});
