import { index, pgTable, text } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-orm/zod';

import { at } from './utility';

const magicLinks = pgTable(
  'magic_links',
  {
    createdAt: at('created_at').notNull(),
    email: text('email').notNull(),
    expiresAt: at('expires_at').notNull(),
    id: text('id').primaryKey(),
    redirectTo: text('redirect_to'),
  },
  (table) => [index('magic_links_expires_at_idx').on(table.expiresAt)],
);

const magicLinksSelectSchema = createSelectSchema(magicLinks);
const magicLinksInsertSchema = createInsertSchema(magicLinks);
const magicLinksUpdateSchema = createUpdateSchema(magicLinks);

export { magicLinks, magicLinksSelectSchema, magicLinksInsertSchema, magicLinksUpdateSchema };
