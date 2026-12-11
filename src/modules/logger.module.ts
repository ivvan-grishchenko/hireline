import type { ConfigType } from '@nestjs/config';
import type { Params } from 'pino-nestjs';

import { AppConfig } from '@config/app.config';
import { Module } from '@nestjs/common';
import { LoggerModule as PinoLoggerModule } from 'pino-nestjs';

@Module({
  imports: [
    PinoLoggerModule.forRootAsync({
      imports: [],
      inject: [AppConfig.KEY],
      providers: [],
      useFactory: (appConfig: ConfigType<typeof AppConfig>): Params => ({
        pinoHttp: {
          level: appConfig.appEnv === 'production' ? 'info' : 'debug',
          name: '@hireline/server',
          redact: [
            'req.body.password',
            'req.body.email',
            'req.headers.authorization',
            'req.headers.cookie',
          ],
          transport: appConfig.appEnv === 'production' ? undefined : { target: 'pino-pretty' },
        },
      }),
    }),
  ],
})
export class LoggerModule {}
