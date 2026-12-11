import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import type { relations } from './relations';

type Database = NodePgDatabase<typeof relations>;

export type { Database };
export {
  emailTokens,
  emailTokensSelectSchema,
  emailTokensInsertSchema,
  emailTokensUpdateSchema,
} from './email-tokens.schema';
export {
  magicLinks,
  magicLinksSelectSchema,
  magicLinksInsertSchema,
  magicLinksUpdateSchema,
} from './magic-links.schema';
export {
  mfaAuthenticators,
  mfaAuthenticatorsSelectSchema,
  mfaAuthenticatorsInsertSchema,
  mfaAuthenticatorsUpdateSchema,
} from './mfa-authenticators.schema';
export {
  mfaFailures,
  mfaFailuresSelectSchema,
  mfaFailuresInsertSchema,
  mfaFailuresUpdateSchema,
} from './mfa-failures.schema';
export {
  mfaRecoveryCodes,
  mfaRecoveryCodesSelectSchema,
  mfaRecoveryCodesInsertSchema,
  mfaRecoveryCodesUpdateSchema,
} from './mfa-recovery-codes.schema';
export {
  oidcLogins,
  oidcLoginsSelectSchema,
  oidcLoginsInsertSchema,
  oidcLoginsUpdateSchema,
} from './oidc-logins.schema';
export {
  refreshTokens,
  refreshTokensSelectSchema,
  refreshTokensInsertSchema,
  refreshTokensUpdateSchema,
} from './refresh-tokens.schema';
export { relations } from './relations';
export {
  sessions,
  sessionsInsertSchema,
  sessionsSelectSchema,
  sessionsUpdateSchema,
} from './sessions.schema';
export {
  userIdentities,
  userIdentitiesSelectSchema,
  userIdentitiesInsertSchema,
  userIdentitiesUpdateSchema,
} from './user-identities.schema';
export { users, usersInsertSchema, usersSelectSchema, usersUpdateSchema } from './users.schema';
