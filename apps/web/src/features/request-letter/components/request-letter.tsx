import type {EventRequest} from '@event-desk/shared';

import {formatDate} from '@/utils/format-date';

type RequestLetterProps = {request: EventRequest};

export function RequestLetter({request}: RequestLetterProps) {
  return (
    <article className="mt-6 max-w-3xl rounded-lg border border-rule bg-sheet p-6 sm:p-10">
      <h1 className="font-display text-3xl leading-tight font-semibold text-balance break-words">
        {request.subject}
      </h1>

      <p className="mt-3 border-b border-rule pb-6 text-soft">
        From {request.senderName},{' '}
        <time dateTime={request.receivedAt}>{formatDate(request.receivedAt)}</time>
      </p>

      <p className="mt-6 text-lg leading-relaxed break-words whitespace-pre-line">{request.body}</p>
    </article>
  );
}
