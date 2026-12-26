import type { ConfigType } from '@nestjs/config';

import { AppConfig } from '@config/app.config';
import { DbConfig } from '@config/db.config';
import { GoogleConfig } from '@config/google.config';
import { JwtConfig } from '@config/jwt.config';
import { MailConfig } from '@config/mail.config';
import { RedisConfig } from '@config/redis.config';
import { TotpConfig } from '@config/totp.config';
import { relations } from '@hireline/database/schema';
import { createKeyv } from '@keyv/redis';
import { AuthModule } from '@module/auth/auth.module';
import { ConfigModule } from '@module/config.module';
import { LoggerModule } from '@module/logger.module';
import { AuthenticationModule, google } from '@nestjs/authentication';
import { CacheModule } from '@nestjs/cache-manager';
import { Logger, Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { DrizzleModule } from '@nestjs/drizzle';
import { FileTemplateEngine, LogMailTransport, MailModule, ResendTransport } from '@nestjs/mail';
import { ThrottlerGuard, ThrottlerModule, days, minutes, normalizeIp } from '@nestjs/throttler';
import { IpUtil } from '@util/ip.util';
import { drizzle } from 'drizzle-orm/node-postgres';
import { join } from 'node:path';

@Module({
  imports: [
    ConfigModule,
    LoggerModule,

    ThrottlerModule.forRoot([
      // Per IP address, on every route: 100 requests a minute.
      { limit: 100, name: 'default', ttl: minutes(1) },
      // Per email and IP address, wherever the request body names an account.
      {
        getTracker: (req) => `${IpUtil.accountEmailTracker(req)}|${normalizeIp(req['ip'])}`,
        limit: 5,
        name: 'account',
        skipIf: (context) => !IpUtil.accountEmailTracker(context.switchToHttp().getRequest()),
        ttl: minutes(15),
      },
    ]),

    CacheModule.registerAsync({
      inject: [RedisConfig.KEY],
      isGlobal: true,
      useFactory: (redisConfig: ConfigType<typeof RedisConfig>) => {
        const logger = new Logger('Redis');
        const redis = createKeyv(redisConfig.url);

        // Required: Keyv throws on an unhandled 'error' event when the connection drops.
        redis.on('error', (err) => logger.error(err));

        return { stores: [redis] };
      },
    }),

    DrizzleModule.forRootAsync({
      inject: [DbConfig.KEY],
      useFactory: (dbConfig: ConfigType<typeof DbConfig>) => ({
        connection: dbConfig.url,
        drizzle,
        relations,
      }),
    }),

    MailModule.forRootAsync({
      imports: [NestConfigModule.forFeature(MailConfig)],
      inject: [AppConfig.KEY, MailConfig.KEY],
      useFactory: (
        appConfig: ConfigType<typeof AppConfig>,
        mailConfig: ConfigType<typeof MailConfig>,
      ) => ({
        from: mailConfig.from,
        templates: new FileTemplateEngine({
          cache: appConfig.appEnv === 'production',
          dir: join(import.meta.dirname, '../mail/templates'),
          layout: 'layout',
        }),
        transport:
          appConfig.appEnv !== 'production'
            ? new LogMailTransport()
            : new ResendTransport({ apiKey: mailConfig.apiKey }),
      }),
    }),

    AuthenticationModule.forRootAsync({
      imports: [
        NestConfigModule.forFeature(JwtConfig),
        NestConfigModule.forFeature(TotpConfig),
        NestConfigModule.forFeature(GoogleConfig),
      ],
      inject: [AppConfig.KEY, JwtConfig.KEY, TotpConfig.KEY, GoogleConfig.KEY],
      useFactory: (
        appConfig: ConfigType<typeof AppConfig>,
        jwtConfig: ConfigType<typeof JwtConfig>,
        totpConfig: ConfigType<typeof TotpConfig>,
        googleConfig: ConfigType<typeof GoogleConfig>,
      ) => ({
        accessToken: {
          audience: appConfig.webUrl,
          issuer: appConfig.appUrl,
          key: jwtConfig.key,
          ttl: jwtConfig.ttl,
        },
        emailVerification: { url: `${appConfig.webUrl}/verify-email` },
        magicLink: { url: `${appConfig.webUrl}/sign-in/magic` },
        mfa: { encryption: { keys: [totpConfig.key] }, issuer: appConfig.appUrl },
        oidc: {
          // The callback route of OidcController, registered with Google.
          callbackUrl: `${appConfig.appUrl}/auth/oidc/:provider/callback`,
          providers: {
            google: google({
              clientId: googleConfig.clientId,
              clientSecret: googleConfig.clientSecret,
            }),
          },
        },
        passwordReset: { url: `${appConfig.webUrl}/reset-password` },
        session: {
          absoluteTtl: days(14), // signed out after 14 days, however active
          idleTtl: days(3), // or after 3 days without a request
          // Stored with every new session, whichever way the customer signed in.
          metadata: (request) => ({ userAgent: request.headers['user-agent'] }),
          // The web app signs in from its own origin; without this the session
          // service refuses the cross-origin write with a 403.
          trustedOrigins: [appConfig.webUrl],
        },
      }),
    }),

    AuthModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
