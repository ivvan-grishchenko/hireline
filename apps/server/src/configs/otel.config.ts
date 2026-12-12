import { registerAs } from '@nestjs/config';
import { z } from 'zod';

import type { Config } from './config';

import { CONFIG_TOKENS } from './config';

const OtelConfigSchema = z.object({
  otlpEndpoint: z.url().default('http://localhost:4318'),
  serviceName: z.string().default('nestjs-api'),
});

type OtelConfigType = z.infer<typeof OtelConfigSchema>;

export const OtelConfig = registerAs<OtelConfigType>(CONFIG_TOKENS.OTEL, () => {
  const config: Config<OtelConfigType> = {
    otlpEndpoint: process.env['OTEL_EXPORTER_OTLP_ENDPOINT'],
    serviceName: process.env['OTEL_SERVICE_NAME'],
  };

  return OtelConfigSchema.parse(config);
});
