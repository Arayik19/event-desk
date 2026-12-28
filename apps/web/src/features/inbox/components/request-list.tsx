import type {EventRequestSummary} from '@event-desk/shared';

import {RequestRow} from './request-row';

type RequestListProps = {requests: EventRequestSummary[]};

export function RequestList({requests}: RequestListProps) {
  return (
    <section aria-labelledby="inbox-heading">
      <h2 id="inbox-heading" className="mb-3 font-display text-2xl font-semibold">
        Inbox
      </h2>

      <ul className="overflow-hidden rounded-lg border border-rule bg-sheet">
        {requests.map((request) => (
          <RequestRow key={request.id} request={request} />
        ))}
      </ul>
    </section>
  );
}
