import type { INestApplication } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppConfig } from '@config/app.config';
import { AllExceptionFilter } from '@filter/all-exception.filter';
import { TracingInterceptor } from '@interceptor/tracing.interceptor';
import {
  StandardSchemaSerializerInterceptor,
  StandardSchemaValidationPipe,
  UnprocessableEntityException,
} from '@nestjs/common';
import { HttpAdapterHost, Reflector } from '@nestjs/core';
import { Logger } from 'pino-nestjs';

type ConfigurationOptions = {
  logger: boolean;
  shutdownHooks: boolean;
};

export const configureApp = (
  app: NestExpressApplication,
  opts: ConfigurationOptions = { logger: true, shutdownHooks: true },
): INestApplication => {
  const httpAdapterHost = app.get(HttpAdapterHost);
  const reflector = app.get(Reflector);
  const appConfig: ConfigType<typeof AppConfig> = app.get(AppConfig.KEY);

  app.useBodyParser('json', { limit: '10mb' });
  app.useBodyParser('urlencoded', { extended: true, limit: '10mb' });
  app.set('query parser', 'extended');
  app.set('trust proxy', 'loopback'); // Trust requests from the loopback address
  if (opts?.logger) app.useLogger(app.get(Logger));
  if (opts?.shutdownHooks) app.enableShutdownHooks();
  app.enableCors({
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
    origin: [appConfig.appUrl, appConfig.webUrl],
  });
  app.enableCsrfProtection({ trustedOrigins: [appConfig.appUrl, appConfig.webUrl] });
  app.useSecurityHeaders({
    contentSecurityPolicy:
      appConfig.appEnv === 'production'
        ? true
        : { directives: { scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'] } },
  });

  app.useGlobalInterceptors(
    new StandardSchemaSerializerInterceptor(reflector),
    new TracingInterceptor(),
  );
  app.useGlobalFilters(new AllExceptionFilter(httpAdapterHost));
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: (issues) =>
        new UnprocessableEntityException({
          errors: issues.map((issue) => ({
            message: issue.message,
            path: issue.path
              ?.map((segment) => (typeof segment === 'object' ? segment.key : segment))
              .join('.'),
          })),
          message: 'Validation failed',
        }),
    }),
  );

  return app;
};
