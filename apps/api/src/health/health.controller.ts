import type {Database} from '../database/create-database.js';

import {sql} from 'drizzle-orm';
import {Get, Inject, Controller} from '@nestjs/common';
import {DATABASE} from '../database/constants.js';

@Controller('health')
export class HealthController {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  @Get()
  async check() {
    await this.database.execute(sql`select 1`);

    return {status: 'ok'};
  }
}
