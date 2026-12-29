import type Anthropic from '@anthropic-ai/sdk';
import type {INestApplication} from '@nestjs/common';
import type {Database} from '../src/database/create-database.js';
import type {AgentModel, ModelReply, ModelMessage} from '../src/agent/agent-model.js';

import request from 'supertest';
import {agentRunSchema} from '@event-desk/shared';
import {it, expect, describe, afterAll, beforeAll, beforeEach} from 'vitest';
import {startApp} from './start-app.js';
import {agentRuns} from '../src/database/schema.js';

const MARTA = '6f0c1b52-6a0e-4f0e-9a51-0d0f5b7c1a01';
const PRIYA = '6f0c1b52-6a0e-4f0e-9a51-0d0f5b7c1a03';

type Reply = {tool: string; input: unknown} | 'text' | 'refusal' | 'schema_enforcement_failed';

/** Plays back a fixed list of replies and records what the agent sent. */
class ScriptedModel implements AgentModel {
  name = 'scripted';
  sent: ModelMessage[][] = [];
  replies: Reply[] = [];
  gate: Promise<void> | null = null;

  async readDetails() {
    await this.gate;

    return {
      facts: [
        {field: 'guests' as const, value: 'about 80', quote: 'about 80 of us'},
        {field: 'budget' as const, value: '50,000', quote: 'budget is 50,000'},
      ],
      missing: [],
      costMicros: 100,
    };
  }

  async next(_system: string, messages: ModelMessage[]): Promise<ModelReply> {
    this.sent.push([...messages]);

    const reply = this.replies.shift() ?? 'text';

    if (reply === 'text')
      return this.reply('end_turn', [{type: 'text', text: 'Hm', citations: null}]);
    if (typeof reply === 'string') return this.reply(reply, []);

    return this.reply('tool_use', [
      {type: 'tool_use', id: `call-${this.sent.length}`, name: reply.tool, input: reply.input},
    ]);
  }

  private reply(stopReason: ModelReply['stopReason'], content: unknown[]): ModelReply {
    return {content: content as Anthropic.Beta.BetaContentBlock[], stopReason, costMicros: 1000};
  }
}

const quote = {
  guests: 80,
  layout: 'theatre',
  roomIds: ['mill-room', 'library'],
  startDate: '2027-05-19',
  endDate: '2027-05-20',
  isCharity: false,
  catering: [{packageId: 'day-delegate', people: 80, servings: 2}],
  message: 'Dear Marta, here is our offer.',
  staffNotes: [],
};

const model = new ScriptedModel();
let app: INestApplication;
let database: Database;

beforeAll(async () => {
  ({app, database} = await startApp(model));
});

beforeEach(async () => {
  await database.delete(agentRuns);
  model.sent = [];
  model.gate = null;
});

afterAll(() => app?.close());

/** Runs the agent and returns every line it streamed. */
async function run(id: string, replies: Reply[]) {
  model.replies = replies;

  const {text} = await request(app.getHttpServer())
    .post(`/requests/${id}/runs`)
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

const lastResult = () => JSON.stringify(model.sent.at(-1)?.at(-1));

describe('POST /requests/:id/runs', () => {
  it('streams each step and ends with a quote priced by code', async () => {
    const updates = await run(MARTA, [
      {
        tool: 'check_availability',
        input: {startDate: '2027-05-19', endDate: '2027-05-20', guests: 80, layout: 'theatre'},
      },
      {tool: 'draft_quote', input: quote},
    ]);
    const last = updates.at(-1)!;

    expect(updates.map(({steps}) => steps.length)).toEqual([0, 1, 2, 3, 3]);
    expect(last).toMatchObject({status: 'done', costUsd: 0.0021, draft: {kind: 'quote'}});
    expect(last.draft?.price?.totalCents).toBe(270_000 + 130_000 + 768_000);

    const {body} = await request(app.getHttpServer()).get(`/requests/${MARTA}/runs/latest`);

    expect(body.run).toEqual(last);
  });

  it('drops a fact whose quote is not in the email', async () => {
    const updates = await run(MARTA, [
      {tool: 'draft_reply', input: {message: 'Hi', staffNotes: []}},
    ]);

    expect(updates.at(-1)?.steps[0]).toMatchObject({facts: [{field: 'guests'}]});
  });

  it('stops a quote for a room that is taken, and tells the agent why', async () => {
    const taken = {
      ...quote,
      guests: 150,
      roomIds: ['orangery'],
      startDate: '2027-06-09',
      endDate: '2027-06-09',
    };
    const updates = await run(PRIYA, [
      {tool: 'draft_quote', input: taken},
      {tool: 'draft_quote', input: {...taken, startDate: '2027-06-11', endDate: '2027-06-11'}},
    ]);

    expect(lastResult()).toContain('Already booked on these dates: The Orangery');
    expect(updates.at(-1)?.draft?.price?.startDate).toBe('2027-06-11');
  });

  it.each([
    ['a room that is too small', {roomIds: ['library']}, 'None of these rooms seats 80'],
    ['an invented discount', {message: 'You get 90% off.'}, 'no tool gave you: 90%'],
    [
      'a date before the email',
      {startDate: '2026-05-19', endDate: '2026-05-20'},
      'must start after',
    ],
    ['input that breaks the schema', {guests: 0}, 'Invalid input'],
  ])('stops a quote with %s', async (_case, change, reason) => {
    const updates = await run(MARTA, [
      {tool: 'draft_quote', input: {...quote, ...change}},
      {tool: 'draft_reply', input: {message: 'Sorry.', staffNotes: []}},
    ]);

    expect(lastResult()).toContain(reason);
    expect(updates.at(-1)?.draft?.kind).toBe('reply');
  });

  it('asks staff to check a charity', async () => {
    const updates = await run(MARTA, [{tool: 'draft_quote', input: {...quote, isCharity: true}}]);

    expect(updates.at(-1)?.draft?.staffNotes.join()).toContain('Check the registration');
  });

  it('reminds the agent to finish, and never sends back a reply that broke the schema', async () => {
    await run(MARTA, [
      'schema_enforcement_failed',
      'text',
      {tool: 'draft_reply', input: {message: 'Hi', staffNotes: []}},
    ]);

    expect(model.sent.map((messages) => messages.length)).toEqual([1, 1, 3]);
    expect(lastResult()).toContain('Finish by calling');
  });

  it.each([
    ['refuses', ['refusal' as const], 'stopped before'],
    ['never finishes', [], 'too long'],
  ])('fails the run but keeps its cost when the AI %s', async (_case, replies, error) => {
    const last = (await run(MARTA, replies)).at(-1)!;

    expect(last.status).toBe('failed');
    expect(last.error).toContain(error);
    expect(last.costUsd).toBeGreaterThan(0);
  });

  it('answers 409 while the agent is already working on the request', async () => {
    let open = () => {};
    model.gate = new Promise((resolve) => (open = resolve));

    const first = run(MARTA, [{tool: 'draft_reply', input: {message: 'Hi', staffNotes: []}}]);

    await expect.poll(() => database.$count(agentRuns)).toBe(1);
    await request(app.getHttpServer()).post(`/requests/${MARTA}/runs`).expect(409);
    open();
    expect((await first).at(-1)?.status).toBe('done');
  });

  it('answers 503 once the month has cost as much as the limit', async () => {
    await database
      .insert(agentRuns)
      .values({model: 'scripted', status: 'done', requestId: MARTA, costMicros: 10_000_000});
    await request(app.getHttpServer()).post(`/requests/${MARTA}/runs`).expect(503);
  });

  it('does not count replays against the limit', async () => {
    await database.insert(agentRuns).values({
      model: 'scripted',
      status: 'done',
      isReplay: true,
      requestId: MARTA,
      costMicros: 10_000_000,
    });

    const updates = await run(MARTA, [
      {tool: 'draft_reply', input: {message: 'Hi', staffNotes: []}},
    ]);

    expect(updates.at(-1)?.status).toBe('done');
  });

  it('answers 404 for an unknown request', async () => {
    await request(app.getHttpServer())
      .post('/requests/00000000-0000-4000-8000-000000000000/runs')
      .expect(404);
  });
});

describe('POST /requests/:id/runs/:runId/decision', () => {
  const reply = {tool: 'draft_reply', input: {message: 'Hello Marta', staffNotes: []}};
  const decide = (requestId: string, runId: string, decision: object) =>
    request(app.getHttpServer())
      .post(`/requests/${requestId}/runs/${runId}/decision`)
      .send(decision);
  const approval = {outcome: 'approved', message: 'Hello Marta, edited'};

  it('keeps the edited text next to the draft of the agent', async () => {
    const {id} = (await run(MARTA, [reply])).at(-1)!;
    const {body} = await decide(MARTA, id, approval).expect(201);

    expect(agentRunSchema.parse(body)).toMatchObject({
      draft: {message: 'Hello Marta'},
      decision: approval,
    });

    const saved = await request(app.getHttpServer()).get(`/requests/${MARTA}/runs/${id}`);

    expect(saved.body).toEqual(body);
  });

  it('accepts one decision only', async () => {
    const {id} = (await run(MARTA, [reply])).at(-1)!;
    const answers = await Promise.all([
      decide(MARTA, id, approval),
      decide(MARTA, id, {outcome: 'rejected', reason: ''}),
    ]);

    expect(answers.map(({status}) => status).sort()).toEqual([201, 409]);
  });

  it.each([
    ['an empty message', {outcome: 'approved', message: '  '}],
    ['an unknown outcome', {outcome: 'sent', message: 'Hi'}],
  ])('answers 400 for %s', async (_case, decision) => {
    const {id} = (await run(MARTA, [reply])).at(-1)!;

    await decide(MARTA, id, decision).expect(400);
  });

  it('answers 409 for a run without a draft, and 404 through the wrong request', async () => {
    const {id} = (await run(MARTA, ['refusal'])).at(-1)!;

    await decide(MARTA, id, approval).expect(409);
    await decide(PRIYA, id, approval).expect(404);
  });

  it('never shows a decision on a sample to the next visitor', async () => {
    const {id} = (await run(MARTA, [reply])).at(-1)!;

    await decide(MARTA, id, approval);

    const {body} = await request(app.getHttpServer()).get(`/requests/${MARTA}/runs/latest`);

    expect(body.run).toBeNull();
  });

  it('shows the decision again on a request that a visitor wrote', async () => {
    const own = await request(app.getHttpServer())
      .post('/requests')
      .send({senderName: 'Dana', subject: 'Team day', body: 'Thirty people, one room in June.'});
    const {id} = (await run(own.body.id, [reply])).at(-1)!;

    await decide(own.body.id, id, approval);

    const {body} = await request(app.getHttpServer()).get(`/requests/${own.body.id}/runs/latest`);

    expect(body.run.decision).toMatchObject(approval);
  });
});

describe('GET /requests/:id/runs/latest', () => {
  it('closes a run that was cut off', async () => {
    await database
      .insert(agentRuns)
      .values({model: 'scripted', requestId: MARTA, startedAt: new Date(Date.now() - 3_600_000)});

    const {body} = await request(app.getHttpServer()).get(`/requests/${MARTA}/runs/latest`);

    expect(body.run).toMatchObject({status: 'failed', error: 'The run was cut off.'});
  });
});
