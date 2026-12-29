export const AGENT_MODEL = Symbol('AGENT_MODEL');

export const SAVED_RUNS = Symbol('SAVED_RUNS');

/** Pause between the steps of a replay, so visitors can follow them. */
export const REPLAY_STEP_MS = 700;

export const MAX_TURNS = 10;

/** No new turn starts after this, so a run always ends well before it counts as cut off. */
export const MAX_RUN_MS = 4 * 60_000;

/** A run older than this was cut off, for example by a restart. */
export const STALE_RUN_MINUTES = 10;

export const DEFAULT_MONTHLY_BUDGET_USD = 10;
