import type {Draft, Decision} from '@event-desk/shared';

/** True when staff approved a text that differs from what the agent wrote. */
export function isEdited(draft: Draft, decision: Decision) {
  return decision.outcome === 'approved' && decision.message !== draft.message.trim();
}
