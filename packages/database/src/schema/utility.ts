import { timestamp, uuid } from 'drizzle-orm/pg-core';

const at = (name: string) => timestamp(name, { mode: 'date', withTimezone: true });
const id = (name?: string) =>
  uuid(name ?? 'id')
    .primaryKey()
    .defaultRandom();

export { at, id };
