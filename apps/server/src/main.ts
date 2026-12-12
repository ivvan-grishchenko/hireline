// oxfmt-ignore
import { otelSdk } from './instrumentation';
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
import { HttpAdapterHost, NestFactory, Reflector } from '@nestjs/core';
import { apiReference } from '@scalar/nestjs-api-reference';
import { Logger } from 'pino-nestjs';

import { AppModule } from './app.module';
import { Openapi } from './openapi';

const bootstrap = async () => {
  otelSdk.start();

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    rawBody: true,
  });

  const httpAdapterHost = app.get(HttpAdapterHost);
  const reflector = app.get(Reflector);
  const appConfig: ConfigType<typeof AppConfig> = app.get(AppConfig.KEY);

  const document = Openapi.setup(app);

  app.useBodyParser('json', { limit: '10mb' });
  app.useBodyParser('urlencoded', { extended: true, limit: '10mb' });
  app.set('query parser', 'extended');
  app.set('trust proxy', 'loopback'); // Trust requests from the loopback address
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();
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
  app.use('/docs', apiReference({ content: document, theme: 'deepSpace' }));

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

  await app.listen(appConfig.appPort);
};
await bootstrap();
