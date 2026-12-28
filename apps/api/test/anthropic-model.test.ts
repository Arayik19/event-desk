import type {Server} from 'node:http';
import type {AddressInfo} from 'node:net';

import {createServer} from 'node:http';
import Anthropic from '@anthropic-ai/sdk';
import {it, expect, describe, afterAll, beforeAll} from 'vitest';
import {createAnthropicModel} from '../src/agent/anthropic-model.js';

const usage = {input_tokens: 1000, output_tokens: 100, cache_read_input_tokens: 10_000};
const bodies: Record<string, unknown>[] = [];
let answer: Record<string, unknown> = {};
let server: Server;
let model: ReturnType<typeof createAnthropicModel>;

// A local stand-in for the Anthropic API. It shows what the SDK really sends.
beforeAll(async () => {
  server = createServer((request, response) => {
    let data = '';
    request.on('data', (chunk) => (data += chunk));
    request.on('end', () => {
      bodies.push(JSON.parse(data));
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify({type: 'message', role: 'assistant', usage, ...answer}));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  const {port} = server.address() as AddressInfo;

  model = createAnthropicModel(
    new Anthropic({apiKey: 'test', baseURL: `http://127.0.0.1:${port}`}),
    'claude-opus-5-6',
  );
});

afterAll(() => server.close());

describe('createAnthropicModel', () => {
  it('reads the details as structured output', async () => {
    const details = {
      facts: [{field: 'guests', value: '80', quote: 'about 80 of us'}],
      missing: ['dates'],
    };

    answer = {stop_reason: 'end_turn', content: [{type: 'text', text: JSON.stringify(details)}]};

    await expect(model.readDetails('email')).resolves.toMatchObject(details);
    expect(bodies.at(-1)).toMatchObject({
      model: 'claude-haiku-5-5',
      output_config: {format: {type: 'json_schema'}},
    });
  });

  it('sends five strict tools and works out the cost', async () => {
    answer = {stop_reason: 'end_turn', content: []};

    const {costMicros} = await model.next('system', [{role: 'user', content: 'email'}]);
    const tools = bodies.at(-1)!.tools as {name: string; strict: boolean; input_schema: object}[];

    expect(costMicros).toBe(1000 * 4 + 100 * 20 + 10_000 * 0.2);
    expect(tools).toHaveLength(5);

    for (const tool of tools) {
      expect(tool.strict).toBe(true);
      expect(tool.input_schema).toMatchObject({type: 'object', additionalProperties: false});
    }
  });
});
