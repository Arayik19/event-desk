import type {AgentRun} from '@event-desk/shared';

export function describeProgress(run: AgentRun | null) {
  if (run?.isReplay) return 'Replaying a saved run…';

  return run?.steps.length ? 'Deciding what to do next…' : 'Reading the email…';
}
