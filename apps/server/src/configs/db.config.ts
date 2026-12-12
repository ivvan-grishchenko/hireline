import { registerAs } from '@nestjs/config';
import { z } from 'zod';

import type { Config } from './config';

import { CONFIG_TOKENS } from './config';

const DbConfigSchema = z
  .object({
    host: z.string(),
    name: z.string(),
    password: z.string(),
    port: z.coerce.number().default(5432),
    url: z.string(),
    user: z.string(),
  })
  .refine(
    (values) =>
      values.url ===
      `postgresql://${values.user}:${values.password}@${values.host}:${values.port}/${values.name}`,
  );

type DbConfigType = z.infer<typeof DbConfigSchema>;

export const DbConfig = registerAs<DbConfigType>(CONFIG_TOKENS.DB, () => {
  const config: Config<DbConfigType> = {
    host: process.env['DB_HOST'],
    name: process.env['DB_NAME'],
    password: process.env['DB_PASSWORD'],
    port: process.env['DB_PORT'],
    url: process.env['DATABASE_URL'],
    user: process.env['DB_USER'],
  };

  return DbConfigSchema.parse(config);
});
