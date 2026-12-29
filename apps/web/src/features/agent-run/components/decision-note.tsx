import type {Draft, Decision} from '@event-desk/shared';

import {isEdited} from '../utils/is-edited';

type DecisionNoteProps = {draft: Draft; decision: Decision};

export function DecisionNote({draft, decision}: DecisionNoteProps) {
  if (decision.outcome === 'rejected') {
    return (
      <div role="status" className="mt-6 border-t border-rule pt-6">
        <p className="font-semibold">Rejected. Nothing goes to the customer.</p>

        {decision.reason ? (
          <p className="mt-1 break-words whitespace-pre-line text-soft">{decision.reason}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div role="status" className="mt-6 border-t border-rule pt-6">
      <p className="font-semibold">
        {isEdited(draft, decision) ? 'Approved with changes.' : 'Approved.'}
      </p>

      <p className="mt-1 text-soft">
        A real hotel would send this email now. This demo never sends any.
      </p>

      {isEdited(draft, decision) ? (
        <details className="mt-4">
          <summary className="cursor-pointer font-semibold text-action">
            What the agent wrote
          </summary>

          <p className="mt-2 break-words whitespace-pre-line text-soft">{draft.message}</p>
        </details>
      ) : null}
    </div>
  );
}
