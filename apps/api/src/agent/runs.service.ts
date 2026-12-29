import type {AgentRun} from '@event-desk/shared';
import type {AgentModel} from './agent-model.js';
import type {Database} from '../database/create-database.js';

import Anthropic from '@anthropic-ai/sdk';
import {eq, lt, and, gte, sql, desc} from 'drizzle-orm';
import {
  Inject,
  Logger,
  Injectable,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {AgentError} from './agent-error.js';
import {agentRuns} from '../database/schema.js';
import {DATABASE} from '../database/constants.js';
import {handleRequest} from './handle-request.js';
import {HotelService} from '../hotel/hotel.service.js';
import {RequestsService} from '../requests/requests.service.js';
import {AGENT_MODEL, STALE_RUN_MINUTES, DEFAULT_MONTHLY_BUDGET_USD} from './constants.js';

type RunRow = typeof agentRuns.$inferSelect;

@Injectable()
export class RunsService {
  private readonly logger = new Logger(RunsService.name);

  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(AGENT_MODEL) private readonly model: AgentModel | null,
    @Inject(HotelService) private readonly hotel: HotelService,
    @Inject(RequestsService) private readonly requests: RequestsService,
  ) {}

  async findLatest(requestId: string): Promise<AgentRun | null> {
    await this.failStaleRuns();

    const [row] = await this.database
      .select()
      .from(agentRuns)
      .where(eq(agentRuns.requestId, requestId))
      .orderBy(desc(agentRuns.startedAt))
      .limit(1);

    return row ? toAgentRun(row) : null;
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
      .where(gte(agentRuns.startedAt, sql`date_trunc('month', now())`));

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

function toAgentRun(row: RunRow): AgentRun {
  const {id, steps, draft, error, status, startedAt, costMicros, finishedAt} = row;

  return {
    id,
    steps,
    draft,
    error,
    status,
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
