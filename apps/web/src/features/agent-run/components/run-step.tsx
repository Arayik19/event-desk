import type {RunStep as Step} from '@event-desk/shared';

import {FactList} from './fact-list';

type RunStepProps = {step: Step};

export function RunStep({step}: RunStepProps) {
  if (step.type === 'details') {
    return (
      <li>
        <h3 className="font-semibold">Read the email</h3>

        <FactList facts={step.facts} />

        {step.missing.length > 0 ? (
          <p className="mt-2 text-brass">Missing: {step.missing.join(', ')}</p>
        ) : null}
      </li>
    );
  }

  return (
    <li>
      <h3 className={`font-semibold ${step.failed ? 'text-brass' : ''}`}>{step.title}</h3>

      <ul className="mt-1 text-soft">
        {step.lines.map((line, index) => (
          <li key={index} className="break-words">
            {line}
          </li>
        ))}
      </ul>
    </li>
  );
}
