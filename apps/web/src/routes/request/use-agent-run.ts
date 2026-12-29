import type {AgentRun} from '@event-desk/shared';

import {useRef, useState, useEffect} from 'react';
import {agentRunSchema, latestRunSchema} from '@event-desk/shared';
import {readLines} from './read-lines';

const POLL_MS = 2000;

const PROBLEMS: Record<number, string> = {
  409: 'The agent is already working on this request. Its progress will show here.',
  503: 'The agent is not available right now. It has no API key yet, or it has used up its budget for this month.',
};
const LOST = 'The connection to the booking desk was lost.';

/** Starts the agent and follows its progress, also when it was started in another tab. */
export function useAgentRun(requestId: string, initialRun: AgentRun | null) {
  const isStreaming = useRef(false);
  const [run, setRun] = useState(initialRun);
  const [problem, setProblem] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const isRunning = run?.status === 'running';

  useEffect(() => {
    if (!isRunning) return;

    const timer = setInterval(async () => {
      if (isStreaming.current) return;

      try {
        const response = await fetch(`/api/requests/${requestId}/runs/latest`);

        if (response.ok) setRun(latestRunSchema.parse(await response.json()).run);
      } catch {
        // Try again on the next tick.
      }
    }, POLL_MS);

    return () => clearInterval(timer);
  }, [isRunning, requestId]);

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
        setRun(agentRunSchema.parse(JSON.parse(line)));
      }
    } catch {
      setProblem(LOST);
    } finally {
      // If the stream broke off early, polling takes over from here.
      isStreaming.current = false;
      setIsStarting(false);
    }
  };

  return {run, start, problem, isBusy: isStarting || isRunning};
}
