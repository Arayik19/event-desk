import type {SavedRun} from '../src/agent/saved-runs.js';
import type {AgentModel} from '../src/agent/agent-model.js';
import type {Database} from '../src/database/create-database.js';

import {Test} from '@nestjs/testing';
import {AppModule} from '../src/app.module.js';
import {DATABASE} from '../src/database/constants.js';
import {setupDatabase} from '../src/database/setup-database.js';
import {SAVED_RUNS, AGENT_MODEL} from '../src/agent/constants.js';
import {createDatabase} from '../src/database/create-database.js';

const url =
  process.env.TEST_DATABASE_URL ??
  'postgres://event_desk:event_desk@localhost:5432/event_desk_test';

/** Starts the API on the test database. Closing the app also closes the database pool. */
export async function startApp(model: AgentModel | null = null, savedRuns: SavedRun[] = []) {
  const database: Database = createDatabase(url);

  await setupDatabase(database);

  const module = await Test.createTestingModule({imports: [AppModule]})
    .overrideProvider(DATABASE)
    .useValue(database)
    .overrideProvider(AGENT_MODEL)
    .useValue(model)
    .overrideProvider(SAVED_RUNS)
    .useValue(savedRuns)
    .compile();
  const app = module.createNestApplication({logger: false});

  await app.init();

  return {app, database};
}
