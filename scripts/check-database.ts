import 'dotenv/config';
import { databaseProvider, openDatabase } from '../server/db.js';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is missing. Add the Supabase Session pooler URI to .env first.');
  process.exit(1);
}
if (databaseProvider() !== 'Supabase PostgreSQL') {
  console.error('DATABASE_URL does not point to a Supabase PostgreSQL host.');
  process.exit(1);
}

const required = ['content', 'admins', 'sessions', 'slots', 'appointments', 'inquiries', 'outbox', 'audit', 'media_assets'];
let db: Awaited<ReturnType<typeof openDatabase>> | undefined;
try {
  db = await openDatabase();
  const tables = await db.query<{ relname: string; relrowsecurity: boolean; api_access: boolean }>(
    `SELECT c.relname, c.relrowsecurity,
      (has_table_privilege('anon', c.oid, 'SELECT')
       OR has_table_privilege('anon', c.oid, 'INSERT')
       OR has_table_privilege('anon', c.oid, 'UPDATE')
       OR has_table_privilege('anon', c.oid, 'DELETE')
       OR has_table_privilege('authenticated', c.oid, 'SELECT')
       OR has_table_privilege('authenticated', c.oid, 'INSERT')
       OR has_table_privilege('authenticated', c.oid, 'UPDATE')
       OR has_table_privilege('authenticated', c.oid, 'DELETE')) AS api_access
     FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
     WHERE n.nspname='public' AND c.relkind='r' AND c.relname=ANY($1::text[])`,
    [required],
  );
  const found = new Map(tables.rows.map((row) => [row.relname, row]));
  const missing = required.filter((name) => !found.has(name));
  const unprotected = required.filter((name) => found.get(name)?.relrowsecurity === false);
  const exposed = required.filter((name) => found.get(name)?.api_access === true);
  const content = await db.query<{ version: number }>('SELECT version FROM content WHERE id=1');
  if (missing.length || unprotected.length || exposed.length || !content.rows.length) {
    console.error('Database check failed.', { missing, unprotected, exposed, contentSeeded: !!content.rows.length });
    process.exitCode = 1;
  } else {
    console.log(`Supabase connected. ${required.length} clinic tables present with RLS and no direct Data API grants; content version ${content.rows[0].version}.`);
  }
} catch (error) {
  const code = (error as { code?: string }).code;
  const reason = code === '28P01' ? 'The database password or user is incorrect.'
    : code === 'ENOTFOUND' || code === 'EAI_AGAIN' ? 'The pooler hostname could not be resolved.'
      : code === 'ETIMEDOUT' || code === 'ENETUNREACH' ? 'The pooler could not be reached from this network.'
        : code?.startsWith('CERT_') ? 'The TLS certificate could not be verified.'
          : 'Check the URI, password, TLS, and network access.';
  console.error(`Could not connect or initialize Supabase${code ? ` (${code})` : ''}. ${reason}`);
  process.exitCode = 1;
} finally {
  await db?.close();
}
