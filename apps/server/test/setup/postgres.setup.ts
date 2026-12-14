import type { DbConfig } from '@config/db.config';
import type { ConfigType } from '@nestjs/config';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';

import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { join } from 'node:path';
import { Pool } from 'pg';

type DatabaseConfigType = ConfigType<typeof DbConfig>;

let container: StartedPostgreSqlContainer;

// oxlint-disable-next-line func-style import/exports-last
export async function setup(project: TestProject) {
  container = await new PostgreSqlContainer('postgres:17-alpine').start();

  const host = container.getHost();
  const port = container.getPort();
  const user = container.getUsername();
  const password = container.getPassword();
  const name = container.getDatabase();
  const url = container.getConnectionUri();

  const databaseConfig: DatabaseConfigType = {
    host,
    name,
    password,
    port,
    url,
    user,
  };

  const pool = new Pool({ connectionString: url });

  try {
    await migrate(drizzle({ client: pool }), {
      migrationsFolder: join(import.meta.dirname, '../../../../packages/database/drizzle'),
      migrationsSchema: 'public',
      migrationsTable: 'migrations',
    });
  } finally {
    await pool.end();
  }

  project.provide('databaseConfig', databaseConfig);
}

// oxlint-disable-next-line func-style import/exports-last
export async function teardown() {
  if (container) await container.stop();
}

declare module 'vitest' {
  export interface ProvidedContext {
    databaseConfig: DatabaseConfigType;
  }
}
