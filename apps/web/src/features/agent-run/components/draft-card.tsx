import type {ReactNode} from 'react';
import type {Draft, Decision} from '@event-desk/shared';

import {PriceTable} from './price-table';

type DraftCardProps = {
  draft: Draft;
  isEditing: boolean;
  decision: Decision | null;
  children: ReactNode;
};

const STATES = {approved: 'Approved', rejected: 'Rejected'};

export function DraftCard({draft, decision, isEditing, children}: DraftCardProps) {
  const {kind, price, message, staffNotes} = draft;
  const state = decision ? STATES[decision.outcome] : 'Draft';
  const text = decision?.outcome === 'approved' ? decision.message : message;

  return (
    <article className="mt-8 rounded-lg border border-rule bg-sheet p-6">
      <h3 className="font-display text-xl font-semibold">
        {state} {kind}
      </h3>

      {isEditing ? null : (
        <p className="mt-4 leading-relaxed break-words whitespace-pre-line">{text}</p>
      )}

      {price ? <PriceTable price={price} /> : null}

      {staffNotes.length > 0 ? (
        <aside className="mt-6 rounded-md bg-brass-wash p-4 text-brass">
          <h4 className="font-semibold">Notes for staff only</h4>

          <ul className="mt-1 list-disc space-y-1 pl-5">
            {staffNotes.map((note, index) => (
              <li key={index}>{note}</li>
            ))}
          </ul>
        </aside>
      ) : null}

      {children}
    </article>
  );
}
