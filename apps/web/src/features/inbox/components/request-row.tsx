import type {EventRequestSummary} from '@event-desk/shared';

import Link from 'next/link';
import {formatDate} from '@/utils/format-date';

type RequestRowProps = {request: EventRequestSummary};

export function RequestRow({request}: RequestRowProps) {
  return (
    <li className="group relative border-b border-rule px-5 py-5 transition-colors last:border-b-0 hover:bg-paper/60 sm:px-6">
      <div className="flex items-baseline justify-between gap-4 text-sm text-soft">
        <span>{request.senderName}</span>

        <time dateTime={request.receivedAt} className="shrink-0 tabular-nums">
          {formatDate(request.receivedAt)}
        </time>
      </div>

      <h3 className="mt-1 font-display text-xl leading-snug font-semibold">
        <Link
          href={`/requests/${request.id}`}
          className="group-hover:text-action after:absolute after:inset-0"
        >
          {request.subject}
        </Link>
      </h3>

      <p className="mt-1 line-clamp-2 text-soft">{request.preview}</p>

      {request.highlight ? (
        <p className="mt-3 inline-block rounded-sm bg-brass-wash px-2 py-0.5 text-sm font-medium text-brass">
          {request.highlight}
        </p>
      ) : null}
    </li>
  );
}
