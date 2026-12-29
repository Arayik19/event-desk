import type {AgentRun, NewDecision} from '@event-desk/shared';
import type {SavedRun} from './saved-runs.js';
import type {AgentModel} from './agent-model.js';
import type {Database} from '../database/create-database.js';

import Anthropic from '@anthropic-ai/sdk';
import {setTimeout as wait} from 'node:timers/promises';
import {eq, lt, and, gte, sql, desc, isNull} from 'drizzle-orm';
import {
  Inject,
  Logger,
  Injectable,
  ConflictException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {AgentError} from './agent-error.js';
import {DATABASE} from '../database/constants.js';
import {handleRequest} from './handle-request.js';
import {HotelService} from '../hotel/hotel.service.js';
import {agentRuns, eventRequests} from '../database/schema.js';
import {RequestsService} from '../requests/requests.service.js';
import {
  SAVED_RUNS,
  AGENT_MODEL,
  REPLAY_STEP_MS,
  STALE_RUN_MINUTES,
  DEFAULT_MONTHLY_BUDGET_USD,
} from './constants.js';

type RunRow = typeof agentRuns.$inferSelect;

@Injectable()
export class RunsService {
  private readonly logger = new Logger(RunsService.name);

  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(AGENT_MODEL) private readonly model: AgentModel | null,
    @Inject(SAVED_RUNS) private readonly savedRuns: SavedRun[],
    @Inject(HotelService) private readonly hotel: HotelService,
    @Inject(RequestsService) private readonly requests: RequestsService,
  ) {}

  /**
   * The run to show when someone opens a request. Everyone shares the samples, so a sample run
   * that carries a decision, which can hold a visitor's own words, is only shown by its own id.
   */
  async findLatest(requestId: string): Promise<AgentRun | null> {
    await this.failStaleRuns();

    const [row] = await this.database
      .select({run: agentRuns, source: eventRequests.source})
      .from(agentRuns)
      .innerJoin(eventRequests, eq(eventRequests.id, agentRuns.requestId))
      .where(and(eq(agentRuns.requestId, requestId), eq(agentRuns.isReplay, false)))
      .orderBy(desc(agentRuns.startedAt))
      .limit(1);

    if (!row || (row.source === 'sample' && row.run.decision)) return null;

    return toAgentRun(row.run);
  }

  async findOne(requestId: string, runId: string): Promise<AgentRun> {
    const [row] = await this.database.select().from(agentRuns).where(isRun(requestId, runId));

    if (!row) throw new NotFoundException('No run with this id');

    return toAgentRun(row);
  }

  /** Records what staff decided. The agent's own draft stays as it was. */
  async decide(requestId: string, runId: string, decision: NewDecision): Promise<AgentRun> {
    const {draft} = await this.findOne(requestId, runId);

    if (!draft) throw new ConflictException('This run has no draft to decide on.');

    const [row] = await this.database
      .update(agentRuns)
      .set({decision: {...decision, decidedAt: new Date().toISOString()}})
      .where(and(isRun(requestId, runId), isNull(agentRuns.decision)))
      .returning();

    if (!row) throw new ConflictException('This draft was already decided on.');

    return toAgentRun(row);
  }

  /** Gives the visitor their own copy of the saved run, or null if this request has none. */
  async startReplay(requestId: string): Promise<AgentRun | null> {
    const saved = this.savedRuns.find((run) => run.requestId === requestId);

    if (!saved) return null;

    await this.requests.findOne(requestId);

    const [row] = await this.database
      .insert(agentRuns)
      .values({
        ...saved,
        status: 'done',
        isReplay: true,
        startedAt: new Date(saved.startedAt),
        finishedAt: new Date(saved.finishedAt),
      })
      .returning();

    return showUntil(toAgentRun(row!), 0);
  }

  /** Reports the copy step by step, the way the original run went. */
  async replay(runId: string, requestId: string, onChange: (run: AgentRun) => void) {
    const run = await this.findOne(requestId, runId);

    for (let count = 1; count <= run.steps.length; count++) {
      await wait(REPLAY_STEP_MS);
      onChange(showUntil(run, count));
    }

    await wait(REPLAY_STEP_MS);
    onChange(run);
  }

  /** Reserves the run. Call `execute` with its id to do the work. */
  async start(requestId: string): Promise<AgentRun> {
    await this.requests.findOne(requestId);

    if (!this.model) throw new ServiceUnavailableException('The agent has no API key yet.');

    await this.assertBudget();
    await this.failStaleRuns();

    const [row] = await this.database
      .insert(agentRuns)
      .values({model: this.model.name, requestId})
      .onConflictDoNothing()
      .returning();

    if (!row) throw new ConflictException('The agent is already working on this request.');

    return toAgentRun(row);
  }

  /** Works through the request, saves every step, and reports the run after each change. */
  async execute(runId: string, requestId: string, onChange: (run: AgentRun) => void) {
    const steps: RunRow['steps'] = [];
    let costMicros = 0;

    const save = async (change: Partial<RunRow>) => {
      const [row] = await this.database
        .update(agentRuns)
        .set({steps, costMicros, ...change})
        .where(eq(agentRuns.id, runId))
        .returning();

      if (row) onChange(toAgentRun(row));
    };

    try {
      const draft = await handleRequest({
        hotel: this.hotel,
        model: this.model!,
        request: await this.requests.findOne(requestId),
        onCost: (micros) => {
          costMicros += micros;
        },
        onStep: async (step) => {
          steps.push(step);
          await save({});
        },
      });

      await save({draft, status: 'done', finishedAt: new Date()});
    } catch (error) {
      this.logger.error(`Run ${runId} failed`, error);
      await save({error: explain(error), status: 'failed', finishedAt: new Date()});
    }
  }

  private async assertBudget() {
    const limit = Number(process.env.MONTHLY_BUDGET_USD ?? DEFAULT_MONTHLY_BUDGET_USD);
    const [row] = await this.database
      .select({micros: sql<string>`coalesce(sum(${agentRuns.costMicros}), 0)`})
      .from(agentRuns)
      .where(
        and(
          eq(agentRuns.isReplay, false),
          gte(agentRuns.startedAt, sql`date_trunc('month', now())`),
        ),
      );

    // "not less than" also stops the agent when the limit is not a number.
    if (!(Number(row!.micros) / 1_000_000 < limit)) {
      throw new ServiceUnavailableException('The agent has used up its budget for this month.');
    }
  }

  private async failStaleRuns() {
    const limit = sql`now() - make_interval(mins => ${STALE_RUN_MINUTES})`;

    await this.database
      .update(agentRuns)
      .set({error: 'The run was cut off.', status: 'failed', finishedAt: new Date()})
      .where(and(eq(agentRuns.status, 'running'), lt(agentRuns.startedAt, limit)));
  }
}

function isRun(requestId: string, runId: string) {
  return and(eq(agentRuns.id, runId), eq(agentRuns.requestId, requestId));
}

/** The run as it looked after its first `count` steps. */
function showUntil(run: AgentRun, count: number): AgentRun {
  return {
    ...run,
    steps: run.steps.slice(0, count),
    draft: null,
    status: 'running',
    finishedAt: null,
  };
}

function toAgentRun(row: RunRow): AgentRun {
  const {id, steps, draft, error, status, decision, isReplay, startedAt, costMicros, finishedAt} =
    row;

  return {
    id,
    steps,
    draft,
    error,
    status,
    decision,
    isReplay,
    costUsd: costMicros / 1_000_000,
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt?.toISOString() ?? null,
  };
}

function explain(error: unknown) {
  if (error instanceof AgentError) return error.message;
  if (error instanceof Anthropic.AuthenticationError) return 'The API key was not accepted.';
  if (error instanceof Anthropic.RateLimitError) return 'The AI service is busy. Try again soon.';
  if (error instanceof Anthropic.APIError) return 'The AI service did not answer properly.';

  return 'Something went wrong while the agent was working.';
}
