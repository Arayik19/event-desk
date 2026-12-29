import type {INestApplication} from '@nestjs/common';
import type {SavedRun} from '../src/agent/saved-runs.js';
import type {Database} from '../src/database/create-database.js';

import request from 'supertest';
import {agentRunSchema} from '@event-desk/shared';
import {it, expect, describe, afterAll, beforeAll, beforeEach} from 'vitest';
import {startApp} from './start-app.js';
import {agentRuns} from '../src/database/schema.js';
import {loadSavedRuns} from '../src/agent/saved-runs.js';
import {collectRuns} from '../src/agent/collect-runs.js';
import {sampleRequests} from '../src/database/seed-data.js';

const MARTA = '6f0c1b52-6a0e-4f0e-9a51-0d0f5b7c1a01';
const JONAS = '6f0c1b52-6a0e-4f0e-9a51-0d0f5b7c1a02';

const saved: SavedRun = {
  requestId: MARTA,
  model: 'scripted',
  costMicros: 9_990_000,
  startedAt: '2026-12-01T10:00:00.000Z',
  finishedAt: '2026-12-01T10:00:30.000Z',
  steps: [{type: 'details', facts: [], missing: ['dates']}],
  draft: {kind: 'reply', price: null, message: 'Which dates?', staffNotes: []},
};

let app: INestApplication;
let database: Database;

beforeAll(async () => {
  ({app, database} = await startApp(null, [saved]));
});

beforeEach(async () => {
  await database.delete(agentRuns);
});

afterAll(() => app?.close());

async function replay() {
  const {text} = await request(app.getHttpServer())
    .post(`/requests/${MARTA}/runs`)
    .buffer(true)
    .parse((response, done) => {
      let data = '';
      response.on('data', (chunk) => (data += chunk));
      response.on('end', () => done(null, data));
    })
    .expect(201)
    .then((response) => ({text: response.body as string}));

  return text
    .trim()
    .split('\n')
    .map((line) => agentRunSchema.parse(JSON.parse(line)));
}

describe('replaying a saved run', () => {
  it('shows the original step by step, without an API key', async () => {
    const updates = await replay();

    expect(updates.map(({steps, status}) => [steps.length, status])).toEqual([
      [0, 'running'],
      [1, 'running'],
      [1, 'done'],
    ]);
    expect(updates.every(({draft}, index) => (draft !== null) === (index === 2))).toBe(true);
    expect(updates.at(-1)).toMatchObject({
      draft: saved.draft,
      costUsd: 9.99,
      isReplay: true,
      startedAt: saved.startedAt,
    });
  });

  it('gives every visitor their own copy, also at the same moment', async () => {
    const [first, second] = await Promise.all([replay(), replay()]);

    expect(first.at(-1)!.id).not.toBe(second.at(-1)!.id);

    const {body} = await request(app.getHttpServer()).get(`/requests/${MARTA}/runs/latest`);

    expect(body.run).toBeNull();
  });

  it('answers 503 for a sample without a saved run when there is no key', async () => {
    await request(app.getHttpServer()).post(`/requests/${JONAS}/runs`).expect(503);
  });
});

describe('collectRuns', () => {
  const live = {
    model: 'live',
    draft: saved.draft,
    status: 'done' as const,
    requestId: JONAS,
    finishedAt: new Date('2026-12-02T10:01:00Z'),
  };

  it('takes the newest live run that was not rejected, and keeps older saved ones', async () => {
    await database.insert(agentRuns).values([
      {...live, startedAt: new Date('2026-12-02T09:00:00Z'), model: 'older'},
      {...live, startedAt: new Date('2026-12-02T10:00:00Z')},
      {
        ...live,
        startedAt: new Date('2026-12-02T11:00:00Z'),
        decision: {outcome: 'rejected', reason: '', decidedAt: '2026-12-02T12:00:00.000Z'},
      },
      {...live, startedAt: new Date('2026-12-02T12:00:00Z'), isReplay: true},
      {...live, startedAt: new Date('2026-12-02T13:00:00Z'), status: 'failed', draft: null},
    ]);

    const runs = await collectRuns(database, [saved]);

    expect(runs[0]).toEqual(saved);
    expect(runs[1]).toMatchObject({model: 'live', startedAt: '2026-12-02T10:00:00.000Z'});
    expect(runs).toHaveLength(2);
  });
});

describe('saved-runs.json', () => {
  it('only holds runs that still match the sample emails', () => {
    for (const {steps, requestId} of loadSavedRuns()) {
      const {body, subject} = sampleRequests.find(({id}) => id === requestId)!;
      const facts = steps.flatMap((step) => (step.type === 'details' ? step.facts : []));

      for (const {quote} of facts) expect(`${subject}\n${body}`).toContain(quote);
    }
  });
});
