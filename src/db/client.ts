import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema.ts';

export type Database = ReturnType<typeof createDatabase>;

/**
 * DATABASE_URL may be a local file (`file:data/pufo.db`) or a hosted libSQL/Turso URL,
 * so the same code runs on a VPS and on serverless hosts.
 */
export function createDatabase(url = process.env.DATABASE_URL ?? 'file:data/pufo.db', authToken = process.env.DATABASE_AUTH_TOKEN) {
  const client = createClient({ url, authToken });
  return drizzle(client, { schema });
}

const globalForDb = globalThis as unknown as { pufoDb?: Database };

export function getDb(): Database {
  globalForDb.pufoDb ??= createDatabase();
  return globalForDb.pufoDb;
}

export { schema };
