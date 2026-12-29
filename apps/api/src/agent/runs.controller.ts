import type {Response} from 'express';
import type {AgentRun, NewDecision} from '@event-desk/shared';

import {newDecisionSchema} from '@event-desk/shared';
import {Get, Res, Body, Post, Param, Inject, Controller, ParseUUIDPipe} from '@nestjs/common';
import {RunsService} from './runs.service.js';
import {ZodValidationPipe} from '../common/zod-validation.pipe.js';

@Controller('requests/:id/runs')
export class RunsController {
  constructor(@Inject(RunsService) private readonly runs: RunsService) {}

  @Get('latest')
  async latest(@Param('id', ParseUUIDPipe) id: string) {
    return {run: await this.runs.findLatest(id)};
  }

  @Get(':runId')
  findOne(@Param('id', ParseUUIDPipe) id: string, @Param('runId', ParseUUIDPipe) runId: string) {
    return this.runs.findOne(id, runId);
  }

  @Post(':runId/decision')
  decide(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('runId', ParseUUIDPipe) runId: string,
    @Body(new ZodValidationPipe(newDecisionSchema)) decision: NewDecision,
  ) {
    return this.runs.decide(id, runId, decision);
  }

  /**
   * Streams the run as it grows, one JSON object per line. The work happens while this response
   * is open, because some hosts pause a server that has no open request.
   */
  @Post()
  async create(@Param('id', ParseUUIDPipe) id: string, @Res() response: Response) {
    const run = (await this.runs.startReplay(id)) ?? (await this.runs.start(id));
    const send = (current: AgentRun) => {
      if (!response.destroyed) response.write(`${JSON.stringify(current)}\n`);
    };

    response.status(201).type('application/x-ndjson').setHeader('cache-control', 'no-store');
    send(run);
    if (run.isReplay) await this.runs.replay(run.id, id, send);
    else await this.runs.execute(run.id, id, send);
    response.end();
  }
}
