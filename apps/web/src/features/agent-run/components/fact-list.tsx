import type {Fact} from '@event-desk/shared';

import {Fragment} from 'react';
import {FACT_LABELS} from '../constants';

type FactListProps = {facts: Fact[]};

export function FactList({facts}: FactListProps) {
  return (
    <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
      {facts.map(({field, value}, index) => (
        <Fragment key={index}>
          <dt className="text-soft">{FACT_LABELS[field]}</dt>

          <dd className="break-words">{value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}
