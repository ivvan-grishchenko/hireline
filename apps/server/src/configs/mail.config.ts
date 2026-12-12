import { registerAs } from '@nestjs/config';
import { z } from 'zod';

import type { Config } from './config';

import { CONFIG_TOKENS } from './config';

const mailConfigSchema = z.object({
  apiKey: z.string(),
  from: z.string(),
});

type MailConfigType = z.infer<typeof mailConfigSchema>;

export const MailConfig = registerAs<MailConfigType>(CONFIG_TOKENS.MAIL, () => {
  const config: Config<MailConfigType> = {
    apiKey: process.env['MAIL_API_KEY'],
    from: process.env['MAIL_FROM'],
  };

  return mailConfigSchema.parse(config);
});
