import type {AgentRun} from '@event-desk/shared';

import {formatDate} from '@/utils/format-date';

type RunSummaryProps = {run: AgentRun};

export function RunSummary({run}: RunSummaryProps) {
  const {costUsd, isReplay, startedAt, finishedAt} = run;
  const seconds = finishedAt
    ? Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 1000)
    : 0;

  return (
    <p className="mt-4 text-sm text-soft">
      {isReplay ? `This is a replay of a real run from ${formatDate(startedAt)}. It took` : 'Took'}{' '}
      {seconds} seconds and cost ${costUsd.toFixed(3)} in AI use.
    </p>
  );
}
