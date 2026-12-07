import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { randomBytes } from 'node:crypto';

process.env.DATA_MODE = 'mock';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
const { AppModule } = await import('../src/app.module.js');

describe('AppController (database-free e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });
  afterEach(async () => app.close());

  it('serves the root status route', async () => {
    await request(app.getHttpServer()).get('/').expect(200).expect('Hello World!');
  });
});
