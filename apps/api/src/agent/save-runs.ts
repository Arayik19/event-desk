import {writeFileSync} from 'node:fs';
import {collectRuns} from './collect-runs.js';
import {sampleRequests} from '../database/seed-data.js';
import {createDatabase} from '../database/create-database.js';
import {loadSavedRuns, SAVED_RUNS_FILE} from './saved-runs.js';

const database = createDatabase(process.env.DATABASE_URL);

try {
  const runs = await collectRuns(database, loadSavedRuns());

  writeFileSync(SAVED_RUNS_FILE, `${JSON.stringify(runs, null, 2)}\n`);

  for (const {id, subject} of sampleRequests) {
    const run = runs.find(({requestId}) => requestId === id);

    console.log(`${run ? `saved ${run.startedAt.slice(0, 10)}` : 'no run yet     '}  ${subject}`);
  }
} finally {
  await database.$client.end();
}
