import type {Draft, Decision, NewDecision} from '@event-desk/shared';

import {useState} from 'react';
import {DraftCard} from './draft-card';
import {ReviewForm} from './review-form';
import {DecisionNote} from './decision-note';
import {ReviewButtons} from './review-buttons';

type DraftReviewProps = {
  draft: Draft;
  decision: Decision | null;
  onDecide: (decision: NewDecision) => Promise<string | null>;
};

/** The draft with the staff's choice under it: approve, edit first, or reject. */
export function DraftReview({draft, decision, onDecide}: DraftReviewProps) {
  const [mode, setMode] = useState<'read' | 'edit' | 'reject'>('read');
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const decide = async (next: NewDecision) => {
    setIsSaving(true);
    setProblem(await onDecide(next));
    setIsSaving(false);
  };

  const back = () => {
    setMode('read');
    setProblem(null);
  };

  return (
    <DraftCard draft={draft} decision={decision} isEditing={!decision && mode === 'edit'}>
      {decision ? <DecisionNote draft={draft} decision={decision} /> : null}

      {!decision && mode === 'read' ? (
        <ReviewButtons
          isSaving={isSaving}
          onEdit={() => setMode('edit')}
          onReject={() => setMode('reject')}
          onApprove={() => decide({outcome: 'approved', message: draft.message})}
        />
      ) : null}

      {!decision && mode === 'edit' ? (
        <ReviewForm
          key="edit"
          rows={12}
          isRequired
          maxLength={10_000}
          isSaving={isSaving}
          defaultValue={draft.message}
          label="Email to the customer"
          submitLabel="Approve this version"
          onCancel={back}
          onSubmit={(message) => decide({outcome: 'approved', message})}
        />
      ) : null}

      {!decision && mode === 'reject' ? (
        <ReviewForm
          key="reject"
          rows={3}
          defaultValue=""
          maxLength={500}
          isSaving={isSaving}
          submitLabel="Reject draft"
          label="What is wrong with it? (optional)"
          onCancel={back}
          onSubmit={(reason) => decide({outcome: 'rejected', reason})}
        />
      ) : null}

      {problem ? (
        <p role="alert" className="mt-4 text-alert">
          {problem}
        </p>
      ) : null}
    </DraftCard>
  );
}
