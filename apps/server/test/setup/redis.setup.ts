import type { RedisConfig } from '@config/redis.config';
import type { ConfigType } from '@nestjs/config';
import type { StartedRedisContainer } from '@testcontainers/redis';
import type { TestProject } from 'vitest/node';

import { RedisContainer } from '@testcontainers/redis';

type RedisConfigType = ConfigType<typeof RedisConfig>;

let container: StartedRedisContainer;

// oxlint-disable-next-line import/exports-last func-style
export async function setup(project: TestProject) {
  container = await new RedisContainer('redis:7.2').start();

  const url = container.getConnectionUrl();

  const redisConfig: RedisConfigType = { url };

  project.provide('redisConfig', redisConfig);
}

// oxlint-disable-next-line func-style import/exports-last
export async function teardown() {
  if (container) await container.stop();
}

declare module 'vitest' {
  export interface ProvidedContext {
    redisConfig: RedisConfigType;
  }
}
