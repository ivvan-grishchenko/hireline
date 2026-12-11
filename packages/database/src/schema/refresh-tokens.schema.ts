import { boolean, index, jsonb, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-orm/zod';

import { at } from './utility';

const refreshTokens = pgTable(
  'refresh_tokens',
  {
    claims: jsonb('claims').$type<Record<string, unknown>>(),
    createdAt: at('created_at').notNull(),
    expiresAt: at('expires_at').notNull(),
    familyExpiresAt: at('family_expires_at').notNull(),
    familyId: text('family_id').notNull(),
    id: text('id').primaryKey(),
    // A family is revoked when any of its tokens is: that covers a successor saved after the revocation.
    revoked: boolean('revoked').notNull().default(false),
    usedAt: at('used_at'),
    userId: uuid('user_id').notNull(),
  },
  (table) => [
    index('refresh_tokens_family_id_idx').on(table.familyId),
    index('refresh_tokens_user_id_idx').on(table.userId),
    index('refresh_tokens_family_expires_at_idx').on(table.familyExpiresAt),
  ],
);

const refreshTokensSelectSchema = createSelectSchema(refreshTokens);
const refreshTokensInsertSchema = createInsertSchema(refreshTokens);
const refreshTokensUpdateSchema = createUpdateSchema(refreshTokens);

export {
  refreshTokens,
  refreshTokensSelectSchema,
  refreshTokensInsertSchema,
  refreshTokensUpdateSchema,
};
