'use client';

import type {AgentRun, EventRequest} from '@event-desk/shared';

import {useAgentRun} from './use-agent-run';
import {AgentPanel} from '@/features/agent-run';
import {RequestLetter} from '@/features/request-letter';

type RequestWorkspaceProps = {request: EventRequest; initialRun: AgentRun | null};

export function RequestWorkspace({request, initialRun}: RequestWorkspaceProps) {
  const {run, start, decide, isBusy, problem} = useAgentRun(request.id, initialRun);
  const facts = run?.steps.flatMap((step) => (step.type === 'details' ? step.facts : [])) ?? [];

  return (
    <div className="mt-6 grid items-start gap-8 lg:grid-cols-2">
      <RequestLetter request={request} quotes={facts.map(({quote}) => quote)} />

      <AgentPanel run={run} isBusy={isBusy} problem={problem} onStart={start} onDecide={decide} />
    </div>
  );
}
