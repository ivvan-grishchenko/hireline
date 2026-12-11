import { registerAs } from '@nestjs/config';
import { z } from 'zod';

import type { Config } from './config';

import { CONFIG_TOKENS } from './config';

const totpConfigSchema = z.object({
  key: z.string(),
});

type TotpConfigType = z.infer<typeof totpConfigSchema>;

export const TotpConfig = registerAs<TotpConfigType>(CONFIG_TOKENS.TOTP, () => {
  const config: Config<TotpConfigType> = {
    key: process.env['TOTP_ENCRYPTION_KEY'],
  };

  return totpConfigSchema.parse(config);
});
