import { boolean, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-orm/zod';

const mfaAuthenticators = pgTable('mfa_authenticators', {
  confirmed: boolean('confirmed').notNull(),
  lastUsedStep: integer('last_used_step'),
  pendingSecret: text('pending_secret'),
  secret: text('secret').notNull(),
  userId: uuid('user_id').primaryKey(),
});

const mfaAuthenticatorsSelectSchema = createSelectSchema(mfaAuthenticators);
const mfaAuthenticatorsInsertSchema = createInsertSchema(mfaAuthenticators);
const mfaAuthenticatorsUpdateSchema = createUpdateSchema(mfaAuthenticators);

export {
  mfaAuthenticators,
  mfaAuthenticatorsSelectSchema,
  mfaAuthenticatorsInsertSchema,
  mfaAuthenticatorsUpdateSchema,
};
