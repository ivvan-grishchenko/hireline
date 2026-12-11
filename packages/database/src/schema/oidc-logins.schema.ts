import { index, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-orm/zod';

import { at } from './utility';

const oidcLogins = pgTable(
  'oidc_logins',
  {
    codeVerifier: text('code_verifier').notNull(),
    createdAt: at('created_at').notNull(),
    expiresAt: at('expires_at').notNull(),
    linkSessionId: text('link_session_id'),
    // Set for "connect your Google account" from a signed-in session.
    linkUserId: uuid('link_user_id'),
    nonce: text('nonce'),
    provider: text('provider').notNull(),
    redirectTo: text('redirect_to'),
    state: text('state').primaryKey(),
  },
  (table) => [index('oidc_logins_expires_at_idx').on(table.expiresAt)],
);

const oidcLoginsSelectSchema = createSelectSchema(oidcLogins);
const oidcLoginsInsertSchema = createInsertSchema(oidcLogins);
const oidcLoginsUpdateSchema = createUpdateSchema(oidcLogins);

export { oidcLogins, oidcLoginsSelectSchema, oidcLoginsInsertSchema, oidcLoginsUpdateSchema };
