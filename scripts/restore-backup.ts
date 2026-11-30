import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { openDatabase } from '../server/db.js';
import { readBackup, restoreBackup } from '../server/backup.js';

const file = process.argv[2];
const passphrase = process.env.BACKUP_PASSPHRASE;
if (!file || !passphrase)
  throw new Error(
    'Usage: set BACKUP_PASSPHRASE and run npm run db:restore -- <backup-file> against a fresh database.',
  );
const backup = readBackup(await readFile(file), passphrase);
const db = await openDatabase();
try {
  await restoreBackup(db, backup);
  console.log(`Restored clinic backup from ${backup.createdAt}.`);
} finally {
  await db.close();
}
