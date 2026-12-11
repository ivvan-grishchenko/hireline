import { index, integer, pgTable, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-orm/zod';

import { at } from './utility';

const mfaFailures = pgTable(
  'mfa_failures',
  {
    failedAt: at('failed_at').notNull(),
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    userId: uuid('user_id').notNull(),
  },
  (table) => [
    index('mfa_failures_user_id_failed_at_idx').on(table.userId, table.failedAt),
    index('mfa_failures_failed_at_idx').on(table.failedAt),
  ],
);

const mfaFailuresSelectSchema = createSelectSchema(mfaFailures);
const mfaFailuresInsertSchema = createInsertSchema(mfaFailures);
const mfaFailuresUpdateSchema = createUpdateSchema(mfaFailures);

export { mfaFailures, mfaFailuresSelectSchema, mfaFailuresInsertSchema, mfaFailuresUpdateSchema };
