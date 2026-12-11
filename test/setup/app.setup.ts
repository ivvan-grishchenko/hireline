import type { INestApplication } from '@nestjs/common';
import type { TestingModuleBuilder } from '@nestjs/testing';

import { DbConfig } from '@config/db.config';
import { Test } from '@nestjs/testing';
import { inject } from 'vitest';

import { AppModule } from '../../src/app.module';

type ConfigureModule = (builder: TestingModuleBuilder) => TestingModuleBuilder;

export const createTestApp = async (configure?: ConfigureModule): Promise<INestApplication> => {
  const databaseConfig = inject('databaseConfig');

  let builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(DbConfig.KEY)
    .useValue(databaseConfig);

  if (configure) builder = configure(builder);

  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication();
  await app.init();

  return app;
};
