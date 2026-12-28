import type {NewEventRequest} from '@event-desk/shared';

import {newEventRequestSchema} from '@event-desk/shared';
import {Get, Body, Post, Param, Inject, Controller, ParseUUIDPipe} from '@nestjs/common';
import {RequestsService} from './requests.service.js';
import {ZodValidationPipe} from '../common/zod-validation.pipe.js';

@Controller('requests')
export class RequestsController {
  constructor(@Inject(RequestsService) private readonly requests: RequestsService) {}

  @Get()
  list() {
    return this.requests.listSamples();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.requests.findOne(id);
  }

  @Post()
  create(@Body(new ZodValidationPipe(newEventRequestSchema)) request: NewEventRequest) {
    return this.requests.create(request);
  }
}
