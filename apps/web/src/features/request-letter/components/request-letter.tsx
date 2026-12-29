import type {EventRequest} from '@event-desk/shared';

import {formatDate} from '@/utils/format-date';
import {splitByQuotes} from '../utils/split-by-quotes';

type RequestLetterProps = {quotes: string[]; request: EventRequest};

export function RequestLetter({quotes, request}: RequestLetterProps) {
  return (
    <article className="rounded-lg border border-rule bg-sheet p-6 sm:p-8">
      <h1 className="font-display text-3xl leading-tight font-semibold text-balance break-words">
        {request.subject}
      </h1>

      <p className="mt-3 border-b border-rule pb-6 text-soft">
        From {request.senderName},{' '}
        <time dateTime={request.receivedAt}>{formatDate(request.receivedAt)}</time>
      </p>

      <p className="mt-6 text-lg leading-relaxed break-words whitespace-pre-line">
        {splitByQuotes(request.body, quotes).map(({text, isQuoted}, index) =>
          isQuoted ? (
            <mark key={index} className="rounded-sm bg-brass-wash px-0.5 text-ink">
              {text}
            </mark>
          ) : (
            text
          ),
        )}
      </p>
    </article>
  );
}
