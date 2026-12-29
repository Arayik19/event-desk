import type {Response} from 'express';
import type {AgentRun} from '@event-desk/shared';

import {Get, Res, Post, Param, Inject, Controller, ParseUUIDPipe} from '@nestjs/common';
import {RunsService} from './runs.service.js';

@Controller('requests/:id/runs')
export class RunsController {
  constructor(@Inject(RunsService) private readonly runs: RunsService) {}

  @Get('latest')
  async latest(@Param('id', ParseUUIDPipe) id: string) {
    return {run: await this.runs.findLatest(id)};
  }

  /**
   * Streams the run as it grows, one JSON object per line. The work happens while this response
   * is open, because some hosts pause a server that has no open request.
   */
  @Post()
  async create(@Param('id', ParseUUIDPipe) id: string, @Res() response: Response) {
    const run = await this.runs.start(id);
    const send = (current: AgentRun) => {
      if (!response.destroyed) response.write(`${JSON.stringify(current)}\n`);
    };

    response.status(201).type('application/x-ndjson').setHeader('cache-control', 'no-store');
    send(run);
    await this.runs.execute(run.id, id, send);
    response.end();
  }
}
