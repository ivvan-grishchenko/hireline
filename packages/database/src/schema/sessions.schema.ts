import { index, jsonb, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-orm/zod';

import { at } from './utility';

const sessions = pgTable(
  'sessions',
  {
    createdAt: at('created_at').notNull(),
    expiresAt: at('expires_at').notNull(),
    id: text('id').primaryKey(),
    lastActiveAt: at('last_active_at').notNull(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    mfa: text('mfa', { enum: ['pending', 'verified'] }),
    userId: uuid('user_id').notNull(),
  },
  (table) => [
    index('sessions_user_id_idx').on(table.userId),
    index('sessions_expires_at_idx').on(table.expiresAt),
  ],
);

const sessionsSelectSchema = createSelectSchema(sessions);
const sessionsInsertSchema = createInsertSchema(sessions);
const sessionsUpdateSchema = createUpdateSchema(sessions);

export { sessions, sessionsSelectSchema, sessionsInsertSchema, sessionsUpdateSchema };
