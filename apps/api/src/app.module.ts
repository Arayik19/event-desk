import {Module} from '@nestjs/common';
import {DatabaseModule} from './database/database.module.js';
import {HealthController} from './health/health.controller.js';
import {RequestsService} from './requests/requests.service.js';
import {RequestsController} from './requests/requests.controller.js';

@Module({
  imports: [DatabaseModule],
  providers: [RequestsService],
  controllers: [HealthController, RequestsController],
})
export class AppModule {}
