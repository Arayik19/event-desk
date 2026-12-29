import {Module} from '@nestjs/common';
import {AgentModule} from './agent/agent.module.js';
import {DatabaseModule} from './database/database.module.js';
import {HealthController} from './health/health.controller.js';

@Module({
  imports: [DatabaseModule, AgentModule],
  controllers: [HealthController],
})
export class AppModule {}
