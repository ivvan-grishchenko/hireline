import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { TestingModuleBuilder } from '@nestjs/testing';

import { DbConfig } from '@config/db.config';
import { RedisConfig } from '@config/redis.config';
import { Test } from '@nestjs/testing';
import { inject } from 'vitest';

import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/configure-app';

type ConfigureModule = (builder: TestingModuleBuilder) => TestingModuleBuilder;

export const createTestApp = async (configure?: ConfigureModule): Promise<INestApplication> => {
  const databaseConfig = inject('databaseConfig');
  const redisConfig = inject('redisConfig');

  let builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(DbConfig.KEY)
    .useValue(databaseConfig)
    .overrideProvider(RedisConfig.KEY)
    .useValue(redisConfig);

  if (configure) builder = configure(builder);

  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app, { logger: false, shutdownHooks: false });
  await app.init();

  return app;
};
