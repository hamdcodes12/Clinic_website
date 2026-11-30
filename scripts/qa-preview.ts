/** Isolated browser QA fixture. Never connects to or changes the clinic database. */
import express from 'express';
import path from 'node:path';
import { openDatabase } from '../server/db.js';
import { createApp } from '../server/app.js';
import { hashPassword } from '../server/auth.js';
delete process.env.DATABASE_URL;
delete process.env.SITE_URL;
const db = await openDatabase('memory://');
await db.query('INSERT INTO admins(id,email,password_hash) VALUES($1,$2,$3)', [
  'qa',
  'qa@example.test',
  await hashPassword('Local-preview-only-2026!'),
]);
const app = createApp(db);
app.use(express.static(path.resolve('dist')));
app.get('/{*path}', (_req, res) => res.sendFile(path.resolve('dist/index.html')));
const server = app.listen(3001, '127.0.0.1', () =>
  console.log(
    'Isolated browser QA: http://localhost:3001 — in-memory database, notifications disabled.',
  ),
);
async function close() {
  server.close();
  await db.close();
  process.exit(0);
}
process.on('SIGINT', close);
process.on('SIGTERM', close);
