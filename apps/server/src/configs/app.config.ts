import { registerAs } from '@nestjs/config';
import { z } from 'zod';

import type { Config } from './config';

import { CONFIG_TOKENS } from './config';

const AppConfigSchema = z.object({
  appEnv: z.literal(['development', 'test', 'production']).default('development'),
  appPort: z.coerce.number().default(3000),
  appUrl: z.url().default('http://localhost:3000'),
  webUrl: z.url().default('http://localhost:4200'),
});

type AppConfigType = z.infer<typeof AppConfigSchema>;

export const AppConfig = registerAs<AppConfigType>(CONFIG_TOKENS.APP, () => {
  const config: Config<AppConfigType> = {
    appEnv: process.env['NODE_ENV'],
    appPort: process.env['APP_PORT'],
    appUrl: process.env['APP_URL'],
    webUrl: process.env['WEB_URL'],
  };

  return AppConfigSchema.parse(config);
});
