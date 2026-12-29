import type {AgentRun, NewDecision} from '@event-desk/shared';

import {RunStep} from './run-step';
import {RunSummary} from './run-summary';
import {DraftReview} from './draft-review';
import {describeProgress} from '../utils/describe-progress';

type AgentPanelProps = {
  isBusy: boolean;
  run: AgentRun | null;
  problem: string | null;
  onStart: () => void;
  onDecide: (decision: NewDecision) => Promise<string | null>;
};

export function AgentPanel({run, isBusy, problem, onStart, onDecide}: AgentPanelProps) {
  return (
    <section aria-labelledby="agent-heading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="agent-heading" className="font-display text-2xl font-semibold">
          The agent
        </h2>

        <button
          type="button"
          disabled={isBusy}
          className="rounded-md bg-action px-5 py-2.5 font-semibold text-on-action disabled:opacity-60"
          onClick={onStart}
        >
          {isBusy ? 'Working…' : run ? 'Start again' : 'Let the agent handle it'}
        </button>
      </div>

      {problem ? (
        <p role="alert" className="mt-4 text-alert">
          {problem}
        </p>
      ) : null}

      {run ? null : (
        <p className="mt-4 text-soft">
          It will read the email, check rooms and policies, and draft an answer. A person approves
          every draft, and prices come from code, not from the AI.
        </p>
      )}

      {run ? (
        <ol className="mt-6 space-y-6 border-l border-rule pl-5">
          {run.steps.map((step, index) => (
            <RunStep key={index} step={step} />
          ))}
        </ol>
      ) : null}

      <p role="status" className="mt-6 text-soft empty:hidden">
        {isBusy ? describeProgress(run) : ''}
      </p>

      {run?.error ? <p className="mt-6 text-alert">{run.error}</p> : null}

      {run?.draft ? (
        <DraftReview key={run.id} draft={run.draft} decision={run.decision} onDecide={onDecide} />
      ) : null}

      {run?.finishedAt ? <RunSummary run={run} /> : null}
    </section>
  );
}
