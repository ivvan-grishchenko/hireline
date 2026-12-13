import { boolean, index, pgEnum, pgTable, text } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-orm/zod';

import { at, id } from './utility';

const rolesEnum = pgEnum('roles', ['user', 'admin']);

const users = pgTable(
  'users',
  {
    createdAt: at('created_at').notNull().defaultNow(),
    email: text('email').notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    id: id(),
    name: text('name'),
    passwordHash: text('password_hash'),
    roles: rolesEnum().notNull().default('user'),
    updatedAt: at('updated_at')
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [index('users_user_id_idx').on(table.id), index('users_email_idx').on(table.email)],
);

const usersSelectSchema = createSelectSchema(users);
const usersInsertSchema = createInsertSchema(users);
const usersUpdateSchema = createUpdateSchema(users);

export { users, usersSelectSchema, usersInsertSchema, usersUpdateSchema, rolesEnum };
