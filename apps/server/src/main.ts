// oxfmt-ignore
import { otelSdk } from './instrumentation';
import type { ConfigType } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppConfig } from '@config/app.config';
import { NestFactory } from '@nestjs/core';
import { apiReference } from '@scalar/nestjs-api-reference';

import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { Openapi } from './openapi';

const bootstrap = async () => {
  otelSdk.start();

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    rawBody: true,
  });

  const appConfig: ConfigType<typeof AppConfig> = app.get(AppConfig.KEY);

  const document = Openapi.setup(app);
  app.use('/docs', apiReference({ content: document, theme: 'deepSpace' }));

  configureApp(app);
  await app.listen(appConfig.appPort);
};
await bootstrap();
