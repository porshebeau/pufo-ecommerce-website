import { migrate } from 'drizzle-orm/libsql/migrator';
import { mkdirSync } from 'node:fs';
import { createDatabase } from '../src/db/client.ts';

try { process.loadEnvFile('.env'); } catch { /* .env is optional */ }
const url = process.env.DATABASE_URL ?? 'file:data/pufo.db';
if (url.startsWith('file:')) mkdirSync('data', { recursive: true });

await migrate(createDatabase(url), { migrationsFolder: 'drizzle' });
console.log(`Migrations applied to ${url}`);
