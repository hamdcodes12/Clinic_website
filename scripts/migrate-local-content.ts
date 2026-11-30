import 'dotenv/config';
import { isDeepStrictEqual } from 'node:util';
import { PGlite } from '@electric-sql/pglite';
import { initialContent, type Content } from '../shared/content.js';
import { contentSchema } from '../shared/validation.js';
import { databaseProvider, getContent, openDatabase } from '../server/db.js';

if (databaseProvider() !== 'Supabase PostgreSQL')
  throw new Error('Set DATABASE_URL to the Supabase Session pooler URI first.');

const source = new PGlite(process.env.DATA_DIR || '.data/postgres');
await source.waitReady;
let target: Awaited<ReturnType<typeof openDatabase>> | undefined;
try {
  const privateTables = ['admins', 'sessions', 'slots', 'appointments', 'inquiries', 'outbox', 'audit', 'media_assets'];
  const existingTables = new Set((await source.query<{ table_name: string }>(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public'",
  )).rows.map((row) => row.table_name));
  for (const table of privateTables) {
    if (!existingTables.has(table)) continue;
    const result = await source.query<{ count: number }>(`SELECT COUNT(*)::int AS count FROM ${table}`);
    if (result.rows[0].count)
      throw new Error(`Local ${table} records exist. Stop: this content-only migration must not omit them.`);
  }
  const local = (await source.query<{ data: Content; version: number }>('SELECT data,version FROM content WHERE id=1')).rows[0];
  if (!local) throw new Error('No local content record was found.');
  contentSchema.parse(local.data);

  target = await openDatabase();
  const remote = await getContent(target);
  if (remote.version !== 1 || !isDeepStrictEqual(remote.data, initialContent))
    throw new Error('Supabase content has already been edited. Nothing was overwritten.');

  const result = await target.query<{ version: number }>(
    'UPDATE content SET data=$1::jsonb,version=$2 WHERE id=1 AND version=1 RETURNING version',
    [JSON.stringify(local.data), local.version],
  );
  if (!result.rows.length) throw new Error('Supabase content changed during migration. Nothing was overwritten.');
  console.log(`Local clinic content moved to Supabase (version ${result.rows[0].version}). No patient or admin records were present locally.`);
} finally {
  await target?.close();
  await source.close();
}
