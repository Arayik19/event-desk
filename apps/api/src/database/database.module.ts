import type {OnApplicationShutdown} from '@nestjs/common';
import type {Database} from './create-database.js';

import {Global, Inject, Module} from '@nestjs/common';
import {DATABASE} from './constants.js';
import {createDatabase} from './create-database.js';

@Global()
@Module({
  exports: [DATABASE],
  providers: [{provide: DATABASE, useFactory: () => createDatabase(process.env.DATABASE_URL)}],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async onApplicationShutdown() {
    await this.database.$client.end();
  }
}
