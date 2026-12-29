import {z} from 'zod';
import {text} from './text.js';

export const factFieldSchema = z.enum([
  'guests',
  'dates',
  'layout',
  'rooms',
  'catering',
  'dietary',
  'access',
  'budget',
  'organisation',
  'other',
]);

/** Something the customer said. `quote` is copied word for word from their request. */
export const factSchema = z.object({
  field: factFieldSchema,
  value: z.string(),
  quote: z.string(),
});

export const agentToolSchema = z.enum([
  'search_policies',
  'check_availability',
  'calculate_price',
  'draft_quote',
  'draft_reply',
]);

export const runStepSchema = z.discriminatedUnion('type', [
  z.object({type: z.literal('details'), facts: factSchema.array(), missing: z.string().array()}),
  z.object({
    type: z.literal('tool'),
    tool: agentToolSchema,
    title: z.string(),
    lines: z.string().array(),
    failed: z.boolean(),
  }),
]);

/** Always worked out by code. Discounts are lines with a negative amount. */
export const priceSchema = z.object({
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  lines: z.object({label: z.string(), detail: z.string(), amountCents: z.int()}).array(),
  totalCents: z.int(),
});

/** What the agent hands to staff: a quote with a price, or a reply such as a question. */
export const draftSchema = z.object({
  kind: z.enum(['quote', 'reply']),
  price: priceSchema.nullable(),
  message: z.string(),
  staffNotes: z.string().array(),
});

/** What staff send when they judge a draft. `message` is the final text, edited or not. */
export const newDecisionSchema = z.discriminatedUnion('outcome', [
  z.object({outcome: z.literal('approved'), message: text(1, 10_000)}),
  z.object({outcome: z.literal('rejected'), reason: text(0, 500)}),
]);

const decidedAt = z.iso.datetime();

export const decisionSchema = z.discriminatedUnion('outcome', [
  z.object({outcome: z.literal('approved'), message: z.string(), decidedAt}),
  z.object({outcome: z.literal('rejected'), reason: z.string(), decidedAt}),
]);

/** `isReplay` marks a copy of a saved run. Its cost and times are those of the original. */
export const agentRunSchema = z.object({
  id: z.uuid(),
  steps: runStepSchema.array(),
  draft: draftSchema.nullable(),
  error: z.string().nullable(),
  status: z.enum(['running', 'done', 'failed']),
  decision: decisionSchema.nullable(),
  isReplay: z.boolean(),
  costUsd: z.number(),
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().nullable(),
});

export const latestRunSchema = z.object({run: agentRunSchema.nullable()});

export type Fact = z.infer<typeof factSchema>;
export type Price = z.infer<typeof priceSchema>;
export type Draft = z.infer<typeof draftSchema>;
export type Decision = z.infer<typeof decisionSchema>;
export type NewDecision = z.infer<typeof newDecisionSchema>;
export type RunStep = z.infer<typeof runStepSchema>;
export type AgentRun = z.infer<typeof agentRunSchema>;
export type FactField = z.infer<typeof factFieldSchema>;
export type AgentTool = z.infer<typeof agentToolSchema>;
