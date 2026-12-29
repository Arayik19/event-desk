import type {SavedRun} from './saved-runs.js';
import type {Database} from '../database/create-database.js';

import {eq, and, sql, desc} from 'drizzle-orm';
import {agentRuns, eventRequests} from '../database/schema.js';

/**
 * Picks the newest finished live run of each sample and skips rejected ones. A sample without
 * such a run keeps what was saved before.
 */
export async function collectRuns(database: Database, saved: SavedRun[]): Promise<SavedRun[]> {
  const rows = await database
    .selectDistinctOn([agentRuns.requestId], {
      requestId: agentRuns.requestId,
      model: agentRuns.model,
      costMicros: agentRuns.costMicros,
      startedAt: agentRuns.startedAt,
      finishedAt: agentRuns.finishedAt,
      steps: agentRuns.steps,
      draft: agentRuns.draft,
    })
    .from(agentRuns)
    .innerJoin(eventRequests, eq(eventRequests.id, agentRuns.requestId))
    .where(
      and(
        eq(agentRuns.status, 'done'),
        eq(agentRuns.isReplay, false),
        eq(eventRequests.source, 'sample'),
        sql`${agentRuns.decision} ->> 'outcome' is distinct from 'rejected'`,
      ),
    )
    .orderBy(agentRuns.requestId, desc(agentRuns.startedAt));

  const runs = new Map(saved.map((run) => [run.requestId, run]));

  for (const {draft, startedAt, finishedAt, ...rest} of rows) {
    runs.set(rest.requestId, {
      ...rest,
      draft: draft!,
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt!.toISOString(),
    });
  }

  return [...runs.values()].sort((a, b) => a.requestId.localeCompare(b.requestId));
}
