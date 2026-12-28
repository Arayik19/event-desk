import type {NodePgDatabase} from 'drizzle-orm/node-postgres';

import pg from 'pg';
import {drizzle} from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';

export type Database = NodePgDatabase<typeof schema> & {$client: pg.Pool};

export function createDatabase(url: string | undefined): Database {
  if (!url)
    throw new Error('DATABASE_URL is not set. Copy apps/api/.env.example to apps/api/.env.');

  const pool = new pg.Pool({connectionString: url});

  // A dropped idle connection must not take the whole server down. The pool opens a new one.
  pool.on('error', (error) => console.error('Idle database connection failed:', error.message));

  return drizzle(pool, {schema});
}
