import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types';

import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTestApp } from './setup/app.setup';

describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('boots the app against the test database and 404s unknown routes', async () => {
    const response = await request(app.getHttpServer()).get('/');

    expect(response.status).toBe(404);
  });

  it('answers 401 on GET /auth/me without a session', async () => {
    const response = await request(app.getHttpServer()).get('/auth/me');

    expect(response.status).toBe(401);
  });
});
