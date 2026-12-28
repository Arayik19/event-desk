import type {Draft} from '@event-desk/shared';

import {PriceTable} from './price-table';

type DraftCardProps = {draft: Draft};

export function DraftCard({draft}: DraftCardProps) {
  const {kind, price, message, staffNotes} = draft;

  return (
    <article className="mt-8 rounded-lg border border-rule bg-sheet p-6">
      <h3 className="font-display text-xl font-semibold">
        {kind === 'quote' ? 'Draft quote' : 'Draft reply'}
      </h3>

      <p className="mt-4 leading-relaxed break-words whitespace-pre-line">{message}</p>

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
    </article>
  );
}
