import type {AgentModel} from './agent-model.js';

import {z} from 'zod';
import Anthropic from '@anthropic-ai/sdk';
import {factSchema} from '@event-desk/shared';
import {betaZodOutputFormat} from '@anthropic-ai/sdk/helpers/beta/zod';
import {transformJSONSchema} from '@anthropic-ai/sdk/lib/transform-json-schema';
import {DETAILS_PROMPT} from './prompts.js';
import {AgentError} from './agent-error.js';
import {modelCostMicros} from './model-cost.js';
import {toolSchemas, toolDescriptions} from './tool-schemas.js';

const DETAILS_MODEL = 'claude-haiku-5-5';
const REQUEST_OPTIONS = {timeout: 90_000, maxRetries: 1};

const detailsSchema = z.object({facts: factSchema.array(), missing: z.string().array()});

const tools = Object.entries(toolSchemas).map(([name, schema]) => ({
  name,
  strict: true,
  description: toolDescriptions[name as keyof typeof toolSchemas],
  input_schema: transformJSONSchema(z.toJSONSchema(schema)) as Anthropic.Beta.BetaTool.InputSchema,
}));

export function createAnthropicModel(client: Anthropic, name: string): AgentModel {
  return {
    name,

    /** A small, cheap model is enough to copy facts out of one email. */
    async readDetails(request) {
      const reply = await client.beta.messages.create(
        {
          model: DETAILS_MODEL,
          system: DETAILS_PROMPT,
          messages: [{role: 'user', content: request}],
          max_tokens: 8000,
          output_config: {effort: 'low', format: betaZodOutputFormat(detailsSchema)},
        },
        REQUEST_OPTIONS,
      );
      const text = reply.content.findLast((block) => block.type === 'text')?.text;

      if (reply.stop_reason !== 'end_turn' || !text) {
        throw new AgentError('The AI could not read this request.');
      }

      return {
        ...detailsSchema.parse(JSON.parse(text)),
        costMicros: modelCostMicros(DETAILS_MODEL, reply.usage),
      };
    },

    async next(system, messages) {
      const reply = await client.beta.messages.create(
        {
          model: name,
          tools,
          system,
          messages,
          max_tokens: 16_000,
          cache_control: {type: 'ephemeral'},
          output_config: {effort: 'medium'},
          // If a safety filter stops a harmless request, let the API try its recommended model.
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
        },
        REQUEST_OPTIONS,
      );

      return {
        content: reply.content,
        stopReason: reply.stop_reason,
        costMicros: modelCostMicros(name, reply.usage),
      };
    },
  };
}
