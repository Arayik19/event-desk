import type {Draft, RunStep, EventRequest} from '@event-desk/shared';
import type {HotelService} from '../hotel/hotel.service.js';
import type {AgentModel, ModelMessage} from './agent-model.js';

import {Toolbox} from './toolbox.js';
import {AgentError} from './agent-error.js';
import {MAX_TURNS, MAX_RUN_MS} from './constants.js';
import {agentPrompt, requestText} from './prompts.js';

const REMINDER = 'Finish by calling draft_quote or draft_reply.';

type HandleRequestOptions = {
  model: AgentModel;
  hotel: HotelService;
  request: EventRequest;
  onCost: (micros: number) => void;
  onStep: (step: RunStep) => Promise<void>;
};

/** The agent loop: ask the model, run the tools it picks, and stop once it hands in a draft. */
export async function handleRequest({
  hotel,
  model,
  request,
  onCost,
  onStep,
}: HandleRequestOptions): Promise<Draft> {
  const details = await model.readDetails(requestText(request));

  onCost(details.costMicros);
  await onStep({
    type: 'details',
    facts: details.facts.filter(({quote}) => isQuoted(quote, request)),
    missing: details.missing,
  });

  const system = agentPrompt(await hotel.listRooms(), await hotel.listPackages());
  const toolbox = new Toolbox(hotel, request.receivedAt.slice(0, 10), system);
  // Only ever added to: the API checks that earlier turns come back unchanged.
  const messages: ModelMessage[] = [{role: 'user', content: requestText(request)}];

  const deadline = Date.now() + MAX_RUN_MS;

  for (let turn = 0; turn < MAX_TURNS && Date.now() < deadline; turn++) {
    const reply = await model.next(system, messages);

    onCost(reply.costMicros);

    // The reply did not match a tool's schema. It must be thrown away, and asking again can work.
    if (reply.stopReason === 'schema_enforcement_failed') continue;

    if (reply.stopReason !== 'tool_use' && reply.stopReason !== 'end_turn') {
      throw new AgentError('The AI stopped before it finished this request.');
    }

    messages.push({role: 'assistant', content: reply.content});

    const calls = reply.content.filter((block) => block.type === 'tool_use');

    if (reply.stopReason === 'end_turn' || calls.length === 0) {
      messages.push({role: 'user', content: REMINDER});
      continue;
    }

    const results = [];

    for (const call of calls) {
      const {text, draft, ...step} = await toolbox.run(call.name, call.input);

      await onStep({type: 'tool', ...step});

      if (draft) return draft;

      results.push({
        type: 'tool_result' as const,
        content: text,
        is_error: step.failed,
        tool_use_id: call.id,
      });
    }

    messages.push({role: 'user', content: results});
  }

  throw new AgentError('The AI took too long without finishing.');
}

/** Drops a "fact" whose quote is not really in the email. */
function isQuoted(quote: string, {body, subject}: EventRequest) {
  return quote.trim().length > 0 && (body.includes(quote) || subject.includes(quote));
}
