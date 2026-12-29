import type Anthropic from '@anthropic-ai/sdk';

// US dollars per million tokens, which is also millionths of a dollar per token.
// Source: https://platform.claude.com/docs/en/about-claude/pricing
const RATES: Record<string, {input: number; output: number; cacheRead: number}> = {
  'claude-opus-5-6': {input: 4, output: 20, cacheRead: 0.2},
  'claude-sonnet-5-6': {input: 2, output: 10, cacheRead: 0.1},
  'claude-haiku-5-5': {input: 0.1, output: 0.5, cacheRead: 0.1},
};

/** For a model that is not in the list, so the monthly limit stops too early, not too late. */
const UNKNOWN_RATE = {input: 10, output: 50, cacheRead: 10};

const CACHE_WRITE_FACTOR = 1.25;

type Usage = Pick<
  Anthropic.Beta.BetaUsage,
  'input_tokens' | 'output_tokens' | 'cache_read_input_tokens' | 'cache_creation_input_tokens'
>;

export function modelCostMicros(model: string, usage: Usage) {
  const rate = RATES[model] ?? UNKNOWN_RATE;

  return Math.ceil(
    usage.input_tokens * rate.input +
      usage.output_tokens * rate.output +
      (usage.cache_read_input_tokens ?? 0) * rate.cacheRead +
      (usage.cache_creation_input_tokens ?? 0) * rate.input * CACHE_WRITE_FACTOR,
  );
}
