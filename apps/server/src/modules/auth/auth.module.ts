import { UserModule } from '@module/user/user.module';
import { Module } from '@nestjs/common';

import {
  CredentialsServiceProvider,
  EmailTokenAuthStoreProvider,
  EmailVerificationCooldownServiceProvider,
  EmailVerificationMailerProvider,
  JwtAuthProviderProvider,
  MagicLinkAuthStoreProvider,
  MagicLinkMailerProvider,
  MfaAuthStoreProvider,
  OidcAuthProviderProvider,
  OidcAuthStoreProvider,
  PasswordResetCooldownServiceProvider,
  PasswordResetMailerProvider,
  RefreshTokenAuthStoreProvider,
  SessionAuthProviderProvider,
  SessionAuthStoreProvider,
  StoreServiceProvider,
} from './auth.provider';
import {
  AuthController,
  EmailVerificationController,
  MagicLinkController,
  MfaController,
  OidcController,
  PasswordResetController,
  TokenController,
} from './controller';

@Module({
  controllers: [
    AuthController,
    EmailVerificationController,
    MagicLinkController,
    MfaController,
    OidcController,
    PasswordResetController,
    TokenController,
  ],
  imports: [UserModule],
  providers: [
    CredentialsServiceProvider,
    EmailTokenAuthStoreProvider,
    EmailVerificationCooldownServiceProvider,
    EmailVerificationMailerProvider,
    JwtAuthProviderProvider,
    MagicLinkAuthStoreProvider,
    MagicLinkMailerProvider,
    MfaAuthStoreProvider,
    OidcAuthProviderProvider,
    OidcAuthStoreProvider,
    PasswordResetCooldownServiceProvider,
    PasswordResetMailerProvider,
    RefreshTokenAuthStoreProvider,
    SessionAuthProviderProvider,
    SessionAuthStoreProvider,
    StoreServiceProvider,
  ],
})
export class AuthModule {}
