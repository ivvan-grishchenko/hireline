import { afterEach, describe, expect, it, vi } from 'vitest';

import { DbConfig } from './db.config';

describe('DbConfig', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('should read the database url from DATABASE_URL', () => {
    vi.stubEnv('DB_HOST', 'localhost');
    vi.stubEnv('DB_NAME', 'hireline');
    vi.stubEnv('DB_PASSWORD', 'secret');
    vi.stubEnv('DB_PORT', '5432');
    vi.stubEnv('DB_USER', 'hireline');
    vi.stubEnv('DATABASE_URL', 'postgresql://hireline:secret@localhost:5432/hireline');
    vi.stubEnv('DB_URL', '');

    expect(DbConfig()).toMatchObject({
      url: 'postgresql://hireline:secret@localhost:5432/hireline',
    });
  });

  it('should not accept the database url from DB_URL', () => {
    vi.stubEnv('DB_HOST', 'localhost');
    vi.stubEnv('DB_NAME', 'hireline');
    vi.stubEnv('DB_PASSWORD', 'secret');
    vi.stubEnv('DB_PORT', '5432');
    vi.stubEnv('DB_USER', 'hireline');
    vi.stubEnv('DATABASE_URL', '');
    vi.stubEnv('DB_URL', 'postgresql://hireline:secret@localhost:5432/hireline');

    expect(() => DbConfig()).toThrow(/invalid|custom/i);
  });
});
