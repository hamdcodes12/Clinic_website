import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import type { Database } from './db.js';

const magic = Buffer.from('MSPHYSIO-BACKUP-v1\n');
const tables = [
  'admins',
  'content',
  'slots',
  'patients',
  'holidays',
  'appointments',
  'patient_notes',
  'inquiries',
  'outbox',
  'audit',
  'media_assets',
  'page_views',
] as const;
type Table = (typeof tables)[number];
export type BackupData = {
  format: 1;
  createdAt: string;
  tables: Record<Table, Record<string, unknown>[]>;
};

export async function createBackup(db: Database, passphrase: string) {
  const data = {} as BackupData['tables'];
  for (const table of tables) {
    const rows = (await db.query(`SELECT * FROM ${table}`)).rows;
    data[table] = rows.map((row) =>
      table === 'media_assets' ? { ...row, bytes: Buffer.from(row.bytes).toString('base64') } : row,
    );
  }
  const plain = Buffer.from(
    JSON.stringify({
      format: 1,
      createdAt: new Date().toISOString(),
      tables: data,
    } satisfies BackupData),
  );
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = scryptSync(passphrase, salt, 32);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([magic, salt, iv, cipher.getAuthTag(), encrypted]);
}

export function readBackup(bytes: Buffer, passphrase: string): BackupData {
  if (!bytes.subarray(0, magic.length).equals(magic))
    throw new Error('Unrecognized clinic backup format.');
  let position = magic.length;
  const salt = bytes.subarray(position, (position += 16));
  const iv = bytes.subarray(position, (position += 12));
  const tag = bytes.subarray(position, (position += 16));
  const decipher = createDecipheriv('aes-256-gcm', scryptSync(passphrase, salt, 32), iv);
  decipher.setAuthTag(tag);
  const data = JSON.parse(
    Buffer.concat([decipher.update(bytes.subarray(position)), decipher.final()]).toString(),
  ) as BackupData;
  if (
    data.format !== 1 ||
    !data.tables ||
    tables.some((table) => !Array.isArray(data.tables[table]))
  )
    throw new Error('Clinic backup is incomplete or uses an unsupported version.');
  return data;
}

export async function restoreBackup(db: Database, backup: BackupData) {
  // Restore only into a new database. This prevents a partial merge with live records.
  for (const table of tables.filter((item) => item !== 'content')) {
    const count = (await db.query(`SELECT COUNT(*)::int AS count FROM ${table}`)).rows[0].count;
    if (count) throw new Error('Restore requires a fresh database with no clinic records.');
  }
  for (const table of tables) {
    for (const row of backup.tables[table]) {
      const columns = Object.keys(row);
      if (!columns.length || columns.some((column) => !/^[a-z_]+$/.test(column)))
        throw new Error('Clinic backup contains an invalid field.');
      const values = columns.map((column) =>
        table === 'media_assets' && column === 'bytes'
          ? Buffer.from(String(row[column]), 'base64')
          : row[column],
      );
      const quoted = columns.map((column) => `"${column}"`).join(',');
      const params = columns.map((_, index) => `$${index + 1}`).join(',');
      if (table === 'content') {
        await db.query(
          `INSERT INTO content(${quoted}) VALUES(${params}) ON CONFLICT(id) DO UPDATE SET data=EXCLUDED.data,version=EXCLUDED.version`,
          values,
        );
      } else {
        await db.query(`INSERT INTO ${table}(${quoted}) VALUES(${params})`, values);
      }
    }
  }
}
