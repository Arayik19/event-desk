export const AGENT_MODEL = Symbol('AGENT_MODEL');

export const MAX_TURNS = 10;

/** No new turn starts after this, so a run always ends well before it counts as cut off. */
export const MAX_RUN_MS = 4 * 60_000;

/** A run older than this was cut off, for example by a restart. */
export const STALE_RUN_MINUTES = 10;

export const DEFAULT_MONTHLY_BUDGET_USD = 10;
