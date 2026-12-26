import { AppConfig } from '@config/app.config';
import { DbConfig } from '@config/db.config';
import { OtelConfig } from '@config/otel.config';
import { RedisConfig } from '@config/redis.config';
import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

@Module({
  imports: [
    NestConfigModule.forRoot({
      cache: true,
      envFilePath: resolve(dirname(fileURLToPath(import.meta.url)), '../../../../.env'),
      isGlobal: true,
      load: [AppConfig, DbConfig, OtelConfig, RedisConfig],
    }),
  ],
})
export class ConfigModule {}
