import type {INestApplication} from '@nestjs/common';
import type {Database} from '../src/database/create-database.js';

import request from 'supertest';
import {Test} from '@nestjs/testing';
import {it, expect, describe, afterAll, beforeAll} from 'vitest';
import {eventRequestSchema, eventRequestSummarySchema} from '@event-desk/shared';
import {AppModule} from '../src/app.module.js';
import {DATABASE} from '../src/database/constants.js';
import {setupDatabase} from '../src/database/setup-database.js';
import {createDatabase} from '../src/database/create-database.js';

const url =
  process.env.TEST_DATABASE_URL ??
  'postgres://event_desk:event_desk@localhost:5432/event_desk_test';

const newRequest = {
  senderName: 'Dana',
  subject: 'Team day',
  body: 'We are 30 people and need a room in June.',
};

let app: INestApplication;
let database: Database;

beforeAll(async () => {
  database = createDatabase(url);
  await setupDatabase(database);

  const module = await Test.createTestingModule({imports: [AppModule]})
    .overrideProvider(DATABASE)
    .useValue(database)
    .compile();

  app = module.createNestApplication();
  await app.init();
});

// Closing the app also closes the database pool.
afterAll(() => app?.close());

describe('GET /health', () => {
  it('reports ok when the database answers', async () => {
    await request(app.getHttpServer()).get('/health').expect(200, {status: 'ok'});
  });
});

describe('GET /requests', () => {
  it('lists the six samples, newest first', async () => {
    const {body} = await request(app.getHttpServer()).get('/requests').expect(200);
    const list = eventRequestSummarySchema.array().parse(body);
    const dates = list.map((item) => item.receivedAt);

    expect(list).toHaveLength(6);
    expect(dates).toEqual([...dates].sort().reverse());
  });
});

describe('GET /requests/:id', () => {
  it('returns the full text of a sample', async () => {
    const id = '6f0c1b52-6a0e-4f0e-9a51-0d0f5b7c1a01';
    const {body} = await request(app.getHttpServer()).get(`/requests/${id}`).expect(200);

    expect(eventRequestSchema.parse(body).body).toContain('about 80 of us');
  });

  it('answers 404 for an unknown id', async () => {
    const id = '00000000-0000-4000-8000-000000000000';

    await request(app.getHttpServer()).get(`/requests/${id}`).expect(404);
  });

  it('answers 400 for an id that is not a UUID', async () => {
    await request(app.getHttpServer()).get('/requests/abc').expect(400);
  });
});

describe('POST /requests', () => {
  it('saves a visitor request, keeps it out of the list, and survives a new setup', async () => {
    const {body} = await request(app.getHttpServer())
      .post('/requests')
      .send(newRequest)
      .expect(201);
    const created = eventRequestSchema.parse(body);
    const {body: list} = await request(app.getHttpServer()).get('/requests');

    expect(created).toMatchObject({...newRequest, source: 'visitor', highlight: null});
    expect(list.map((item: {id: string}) => item.id)).not.toContain(created.id);

    await setupDatabase(database);
    await request(app.getHttpServer()).get(`/requests/${created.id}`).expect(200);
  });

  it('ignores fields a visitor must not set', async () => {
    const {body} = await request(app.getHttpServer())
      .post('/requests')
      .send({...newRequest, source: 'sample', highlight: 'Best offer'})
      .expect(201);

    expect(body).toMatchObject({source: 'visitor', highlight: null});
  });

  it.each([
    ['missing fields', {}],
    ['a NUL character', {...newRequest, body: `${newRequest.body}\0`}],
  ])('answers 400 for %s', async (_case, payload) => {
    const {body} = await request(app.getHttpServer()).post('/requests').send(payload).expect(400);

    expect(Object.keys(body.errors).length).toBeGreaterThan(0);
  });
});
