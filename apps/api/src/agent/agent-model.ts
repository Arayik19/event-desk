import type {Fact} from '@event-desk/shared';
import type Anthropic from '@anthropic-ai/sdk';

export type ModelMessage = Anthropic.Beta.BetaMessageParam;

export type Details = {facts: Fact[]; missing: string[]};

export type ModelReply = {
  content: Anthropic.Beta.BetaContentBlock[];
  stopReason: Anthropic.Beta.BetaStopReason | null;
  costMicros: number;
};

/** The two things the agent asks of an AI model. Tests use a scripted stand-in. */
export type AgentModel = {
  name: string;
  next: (system: string, messages: ModelMessage[]) => Promise<ModelReply>;
  readDetails: (request: string) => Promise<Details & {costMicros: number}>;
};
