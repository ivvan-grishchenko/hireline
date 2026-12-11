import { index, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-orm/zod';

import { at } from './utility';

const emailTokens = pgTable(
  'email_tokens',
  {
    createdAt: at('created_at').notNull(),
    email: text('email').notNull(),
    expiresAt: at('expires_at').notNull(),
    fingerprint: text('fingerprint'),
    id: text('id').primaryKey(),
    purpose: text('purpose', { enum: ['password-reset', 'email-verification'] }).notNull(),
    userId: uuid('user_id').notNull(),
  },
  (table) => [
    index('email_tokens_user_id_purpose_idx').on(table.userId, table.purpose),
    index('email_tokens_expires_at_idx').on(table.expiresAt),
  ],
);

const emailTokensSelectSchema = createSelectSchema(emailTokens);
const emailTokensInsertSchema = createInsertSchema(emailTokens);
const emailTokensUpdateSchema = createUpdateSchema(emailTokens);

export { emailTokens, emailTokensSelectSchema, emailTokensInsertSchema, emailTokensUpdateSchema };
