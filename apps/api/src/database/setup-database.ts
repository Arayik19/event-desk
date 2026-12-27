import type {Database} from './create-database.js';

import {fileURLToPath} from 'node:url';
import {migrate} from 'drizzle-orm/node-postgres/migrator';
import {seedDatabase} from './seed-database.js';

const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));

/** Brings the tables up to date and refreshes the invented hotel. Safe to run many times. */
export async function setupDatabase(database: Database) {
  await migrate(database, {migrationsFolder});
  await seedDatabase(database);
}
