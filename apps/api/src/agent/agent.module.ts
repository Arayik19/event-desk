import {Module} from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import {AGENT_MODEL} from './constants.js';
import {RunsService} from './runs.service.js';
import {RunsController} from './runs.controller.js';
import {HotelModule} from '../hotel/hotel.module.js';
import {createAnthropicModel} from './anthropic-model.js';
import {RequestsModule} from '../requests/requests.module.js';

/** Without a key the site still works: requests can be read, but the agent cannot start. */
function createModel() {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) return null;

  return createAnthropicModel(
    new Anthropic({apiKey}),
    process.env.AGENT_MODEL ?? 'claude-opus-5-6',
  );
}

@Module({
  imports: [HotelModule, RequestsModule],
  providers: [RunsService, {provide: AGENT_MODEL, useFactory: createModel}],
  controllers: [RunsController],
})
export class AgentModule {}
