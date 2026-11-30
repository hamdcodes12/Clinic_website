import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { openDatabase } from '../server/db.js';
import { hashPassword } from '../server/auth.js';

const username = process.env.ADMIN_USERNAME?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!username || !/^[a-z0-9_]{3,32}$/.test(username) || !password || password.length < 8 || password.length > 128) {
  throw new Error('Set ADMIN_USERNAME (3–32 letters, digits, or underscores) and ADMIN_PASSWORD (8–128 characters).');
}
const db = await openDatabase();
try {
  const existing = (await db.query<{ id: string }>('SELECT id FROM admins WHERE username=$1', [username])).rows[0];
  const id = existing?.id || randomUUID();
  const passwordHash = await hashPassword(password);
  if (existing) {
    await db.query('UPDATE admins SET password_hash=$1 WHERE id=$2', [passwordHash, id]);
  } else {
    await db.query('INSERT INTO admins(id,email,username,password_hash) VALUES($1,$2,$3,$4)', [
      id, `${username}@admin.invalid`, username, passwordHash,
    ]);
  }
  await db.query('DELETE FROM sessions WHERE admin_id=$1', [id]);
  await db.query('INSERT INTO audit(id,actor,action) VALUES($1,$2,$3)', [randomUUID(), username, existing ? 'Administrator password updated' : 'Administrator account created']);
  console.log(`Administrator ${username} is ready. Sign in at /admin.`);
} finally {
  await db.close();
}
