import {setupDatabase} from './setup-database.js';
import {createDatabase} from './create-database.js';

const database = createDatabase(process.env.DATABASE_URL);

try {
  await setupDatabase(database);
  console.log('Database is ready.');
} finally {
  await database.$client.end();
}
