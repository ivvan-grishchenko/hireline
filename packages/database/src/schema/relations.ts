import { defineRelations } from 'drizzle-orm';

import { emailTokens } from './email-tokens.schema';
import { mfaAuthenticators } from './mfa-authenticators.schema';
import { mfaFailures } from './mfa-failures.schema';
import { mfaRecoveryCodes } from './mfa-recovery-codes.schema';
import { oidcLogins } from './oidc-logins.schema';
import { refreshTokens } from './refresh-tokens.schema';
import { sessions } from './sessions.schema';
import { userIdentities } from './user-identities.schema';
import { users } from './users.schema';

export const relations = defineRelations(
  {
    emailTokens,
    mfaAuthenticators,
    mfaFailures,
    mfaRecoveryCodes,
    oidcLogins,
    refreshTokens,
    sessions,
    userIdentities,
    users,
  },
  (r) => ({
    emailTokens: {
      user: r.one.users({ from: r.emailTokens.userId, to: r.users.id }),
    },
    mfaAuthenticators: {
      user: r.one.users({ from: r.mfaAuthenticators.userId, to: r.users.id }),
    },
    mfaFailures: {
      user: r.one.users({ from: r.mfaFailures.userId, to: r.users.id }),
    },
    mfaRecoveryCodes: {
      user: r.one.users({ from: r.mfaRecoveryCodes.userId, to: r.users.id }),
    },
    oidcLogins: {
      linkSession: r.one.sessions({ from: r.oidcLogins.linkSessionId, to: r.sessions.id }),
      linkUser: r.one.users({ from: r.oidcLogins.linkUserId, to: r.users.id }),
    },
    refreshTokens: {
      user: r.one.users({ from: r.refreshTokens.userId, to: r.users.id }),
    },
    sessions: {
      oidcLogins: r.many.oidcLogins(),
      user: r.one.users({ from: r.sessions.userId, to: r.users.id }),
    },
    userIdentities: {
      user: r.one.users({ from: r.userIdentities.userId, to: r.users.id }),
    },
    users: {
      emailTokens: r.many.emailTokens(),
      mfaAuthenticator: r.one.mfaAuthenticators(),
      mfaFailures: r.many.mfaFailures(),
      mfaRecoveryCodes: r.many.mfaRecoveryCodes(),
      oidcLogins: r.many.oidcLogins(),
      refreshTokens: r.many.refreshTokens(),
      sessions: r.many.sessions(),
      userIdentities: r.many.userIdentities(),
    },
  }),
);
