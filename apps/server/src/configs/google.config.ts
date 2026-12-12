import { registerAs } from '@nestjs/config';
import { z } from 'zod';

import type { Config } from './config';

import { CONFIG_TOKENS } from './config';

const googleConfigSchema = z.object({
  clientId: z.string(),
  clientSecret: z.string(),
});

type GoogleConfigType = z.infer<typeof googleConfigSchema>;

export const GoogleConfig = registerAs<GoogleConfigType>(CONFIG_TOKENS.GOOGLE, () => {
  const config: Config<GoogleConfigType> = {
    clientId: process.env['GOOGLE_CLIENT_ID'],
    clientSecret: process.env['GOOGLE_CLIENT_SECRET'],
  };

  return googleConfigSchema.parse(config);
});
