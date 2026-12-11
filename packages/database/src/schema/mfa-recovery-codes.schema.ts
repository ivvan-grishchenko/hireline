import { pgTable, primaryKey, text, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-orm/zod';

const mfaRecoveryCodes = pgTable(
  'mfa_recovery_codes',
  {
    codeHash: text('code_hash').notNull(),
    userId: uuid('user_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.codeHash] })],
);

const mfaRecoveryCodesSelectSchema = createSelectSchema(mfaRecoveryCodes);
const mfaRecoveryCodesInsertSchema = createInsertSchema(mfaRecoveryCodes);
const mfaRecoveryCodesUpdateSchema = createUpdateSchema(mfaRecoveryCodes);

export {
  mfaRecoveryCodes,
  mfaRecoveryCodesSelectSchema,
  mfaRecoveryCodesInsertSchema,
  mfaRecoveryCodesUpdateSchema,
};
