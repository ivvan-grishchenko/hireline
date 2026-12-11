import type { Duration } from '@nestjs/mail';

import { registerAs } from '@nestjs/config';
import { z } from 'zod';

import type { Config } from './config';

import { CONFIG_TOKENS } from './config';

const jwtConfigSchema = z.object({
  key: z.string(),
  ttl: z.custom<Duration>(),
});

type JwtConfigType = z.infer<typeof jwtConfigSchema>;

export const JwtConfig = registerAs<JwtConfigType>(CONFIG_TOKENS.JWT, () => {
  const config: Config<JwtConfigType> = {
    key: process.env['JWT_SECRET'],
    ttl: process.env['JWT_TTL'],
  };

  return jwtConfigSchema.parse(config);
});
