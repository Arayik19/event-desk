import {Module} from '@nestjs/common';
import {RequestsService} from './requests.service.js';
import {RequestsController} from './requests.controller.js';

@Module({
  exports: [RequestsService],
  providers: [RequestsService],
  controllers: [RequestsController],
})
export class RequestsModule {}
