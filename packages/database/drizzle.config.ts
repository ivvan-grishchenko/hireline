import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

config({ path: resolve(__dirname, '../../.env') });

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  dbCredentials: {
    // oxlint-disable-next-line typescript/no-non-null-assertion
    url: process.env['DATABASE_URL']!,
  },
  dialect: 'postgresql',
  migrations: { schema: 'public', table: 'migrations' },
  out: './drizzle',
  schema: './src/schema/*.schema.ts',
});
