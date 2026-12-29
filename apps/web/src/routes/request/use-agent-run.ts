import type {AgentRun, NewDecision} from '@event-desk/shared';

import {useRef, useState, useEffect} from 'react';
import {agentRunSchema, latestRunSchema} from '@event-desk/shared';
import {readLines} from './read-lines';

const POLL_MS = 2000;

const PROBLEMS: Record<number, string> = {
  409: 'The agent is already working on this request. Its progress will show here.',
  503: 'The agent is not available right now. It has no API key yet, or it has used up its budget for this month.',
};
const DECIDED = 'Someone already decided on this draft. Reload the page to see it.';
const NOT_SAVED = 'Your decision was not saved. Try again.';
const LOST = 'The connection to the booking desk was lost.';

/** Starts the agent and follows its progress, also when it was started in another tab. */
export function useAgentRun(requestId: string, initialRun: AgentRun | null) {
  const isStreaming = useRef(false);
  const [run, setRun] = useState(initialRun);
  const [problem, setProblem] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const isRunning = run?.status === 'running';
  const runId = run?.id;

  useEffect(() => {
    if (!isRunning) return;

    const timer = setInterval(async () => {
      if (isStreaming.current) return;

      try {
        const response = await fetch(`/api/requests/${requestId}/runs/${runId}`);

        if (response.ok) setRun(agentRunSchema.parse(await response.json()));
      } catch {
        // Try again on the next tick.
      }
    }, POLL_MS);

    return () => clearInterval(timer);
  }, [runId, isRunning, requestId]);

  /** Puts the run in the address, so a reload or a shared link shows this run again. */
  const show = (next: AgentRun) => {
    setRun(next);
    window.history.replaceState(null, '', `?run=${next.id}`);
  };

  /** Saves what staff decided. Returns what went wrong, or null. */
  const decide = async (decision: NewDecision) => {
    try {
      const response = await fetch(`/api/requests/${requestId}/runs/${runId}/decision`, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify(decision),
      });

      if (response.status === 409) return DECIDED;
      if (!response.ok) return NOT_SAVED;

      show(agentRunSchema.parse(await response.json()));

      return null;
    } catch {
      return NOT_SAVED;
    }
  };

  const start = async () => {
    setProblem(null);
    setIsStarting(true);
    isStreaming.current = true;

    try {
      const response = await fetch(`/api/requests/${requestId}/runs`, {method: 'POST'});

      if (response.status === 409) {
        const latest = await fetch(`/api/requests/${requestId}/runs/latest`);

        setRun(latestRunSchema.parse(await latest.json()).run);
      }

      if (!response.ok || !response.body) {
        setProblem(PROBLEMS[response.status] ?? 'The booking desk did not answer. Try again.');

        return;
      }

      for await (const line of readLines(response.body)) {
        setIsStarting(false);
        show(agentRunSchema.parse(JSON.parse(line)));
      }
    } catch {
      setProblem(LOST);
    } finally {
      // If the stream broke off early, polling takes over from here.
      isStreaming.current = false;
      setIsStarting(false);
    }
  };

  return {run, start, decide, problem, isBusy: isStarting || isRunning};
}
