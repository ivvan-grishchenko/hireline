import { registerAs } from '@nestjs/config';
import { z } from 'zod';

import type { Config } from './config';

import { CONFIG_TOKENS } from './config';

const redisUrlSchema = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    let url: URL;

    try {
      url = new URL(value);
    } catch {
      ctx.addIssue({ code: 'custom', message: 'Invalid URL' });
      return;
    }

    if (url.protocol !== 'redis:' && url.protocol !== 'rediss:') {
      ctx.addIssue({ code: 'custom', message: 'Protocol must be redis:// or rediss://' });
    }

    if (!url.hostname) ctx.addIssue({ code: 'custom', message: 'Host is required' });

    // Optional db index in the path, e.g. redis://localhost:6379/2
    const db = url.pathname.slice(1);
    if (db && !/^\d+$/.test(db)) {
      ctx.addIssue({ code: 'custom', message: 'Database must be a non-negative integer' });
    }
  });

const redisConfigSchema = z.object({
  url: redisUrlSchema,
});

type RedisConfigType = z.infer<typeof redisConfigSchema>;

export const RedisConfig = registerAs<RedisConfigType>(CONFIG_TOKENS.REDIS, () => {
  const config: Config<RedisConfigType> = {
    url: process.env['REDIS_URL'],
  };

  return redisConfigSchema.parse(config);
});
