import { index, pgTable, text, unique, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-orm/zod';

import { users } from './users.schema';
import { at, id } from './utility';

const userIdentities = pgTable(
  'user_identities',
  {
    createdAt: at('created_at').notNull().defaultNow(),
    id: id(),
    provider: text('provider').notNull(),
    subject: text('subject').notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
  },
  (table) => [
    unique('user_identities_provider_subject_uq').on(table.provider, table.subject),
    index('user_identities_user_id_idx').on(table.userId),
  ],
);

const userIdentitiesSelectSchema = createSelectSchema(userIdentities);
const userIdentitiesInsertSchema = createInsertSchema(userIdentities);
const userIdentitiesUpdateSchema = createUpdateSchema(userIdentities);

export {
  userIdentities,
  userIdentitiesSelectSchema,
  userIdentitiesInsertSchema,
  userIdentitiesUpdateSchema,
};
