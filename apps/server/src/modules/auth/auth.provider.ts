import type { Provider } from '@nestjs/common';

import { AUTH_INJECT } from './auth.enum';
import { EmailVerificationMailer, MagicLinkMailer, PasswordResetMailer } from './handler';
import { JwtAuthProvider, OidcAuthProvider, SessionAuthProvider } from './provider';
import {
  CredentialsService,
  EmailVerificationCooldownService,
  ResetPasswordCooldownService,
  StoreService,
} from './service';
import {
  EmailTokenAuthStore,
  MagicLinkAuthStore,
  MfaAuthStore,
  OidcAuthStore,
  RefreshTokenAuthStore,
  SessionAuthStore,
} from './store';

const CredentialsServiceProvider: Provider = {
  provide: AUTH_INJECT.CREDENTIALS_SERVICE,
  useClass: CredentialsService,
};

const EmailTokenAuthStoreProvider: Provider = {
  provide: AUTH_INJECT.EMAIL_TOKEN_AUTH_STORE,
  useClass: EmailTokenAuthStore,
};

const EmailVerificationCooldownServiceProvider: Provider = {
  provide: AUTH_INJECT.EMAIL_VERIFICATION_COOLDOWN_SERVICE,
  useClass: EmailVerificationCooldownService,
};

const EmailVerificationMailerProvider: Provider = {
  provide: AUTH_INJECT.EMAIL_VERIFICATION_MAILER,
  useClass: EmailVerificationMailer,
};

const JwtAuthProviderProvider: Provider = {
  provide: AUTH_INJECT.JWT_AUTH_PROVIDER,
  useClass: JwtAuthProvider,
};

const MagicLinkAuthStoreProvider: Provider = {
  provide: AUTH_INJECT.MAGIC_LINK_AUTH_STORE,
  useClass: MagicLinkAuthStore,
};

const MagicLinkMailerProvider: Provider = {
  provide: AUTH_INJECT.MAGIC_LINK_MAILER,
  useClass: MagicLinkMailer,
};

const MfaAuthStoreProvider: Provider = {
  provide: AUTH_INJECT.MFA_AUTH_STORE,
  useClass: MfaAuthStore,
};

const OidcAuthProviderProvider: Provider = {
  provide: AUTH_INJECT.OIDC_AUTH_PROVIDER,
  useClass: OidcAuthProvider,
};

const OidcAuthStoreProvider: Provider = {
  provide: AUTH_INJECT.OIDC_AUTH_STORE,
  useClass: OidcAuthStore,
};

const PasswordResetCooldownServiceProvider: Provider = {
  provide: AUTH_INJECT.PASSWORD_RESET_COOLDOWN_SERVICE,
  useClass: ResetPasswordCooldownService,
};

const PasswordResetMailerProvider: Provider = {
  provide: AUTH_INJECT.PASSWORD_RESET_MAILER,
  useClass: PasswordResetMailer,
};

const RefreshTokenAuthStoreProvider: Provider = {
  provide: AUTH_INJECT.REFRESH_TOKEN_AUTH_STORE,
  useClass: RefreshTokenAuthStore,
};

const SessionAuthProviderProvider: Provider = {
  provide: AUTH_INJECT.SESSION_AUTH_PROVIDER,
  useClass: SessionAuthProvider,
};

const SessionAuthStoreProvider: Provider = {
  provide: AUTH_INJECT.SESSION_AUTH_STORE,
  useClass: SessionAuthStore,
};

const StoreServiceProvider: Provider = {
  provide: AUTH_INJECT.STORE_SERVICE,
  useClass: StoreService,
};

export {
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
};
