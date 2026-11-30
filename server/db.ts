import 'dotenv/config';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';
import { mkdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { initialContent, type Content } from '../shared/content.js';
export interface Database {
  provider: string;
  query<T = Record<string, any>>(sql: string, params?: any[]): Promise<{ rows: T[] }>;
  close(): Promise<void>;
}
const appTables = ['content', 'admins', 'sessions', 'slots', 'appointments', 'patients', 'patient_notes', 'holidays', 'page_views', 'inquiries', 'outbox', 'audit', 'media_assets'] as const;

export function databaseProvider(url = process.env.DATABASE_URL) {
  if (!url) return 'Embedded PostgreSQL · local development';
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host.endsWith('.supabase.co') || host.endsWith('.supabase.com')
      ? 'Supabase PostgreSQL'
      : 'PostgreSQL';
  } catch {
    return 'PostgreSQL';
  }
}

function isSupabaseConnection(url: string) {
  return databaseProvider(url) === 'Supabase PostgreSQL';
}
export async function openDatabase(
  location = process.env.DATA_DIR || '.data/postgres',
): Promise<Database> {
  let db: Database;
  const configuredUrl = process.env.DATABASE_URL;
  const useRemote = !!configuredUrl && location !== 'memory://';
  if (configuredUrl && location !== 'memory://') {
    const parsed = new URL(configuredUrl);
    if (!['postgres:', 'postgresql:'].includes(parsed.protocol))
      throw new Error('DATABASE_URL must be a PostgreSQL connection string.');
    const supabase = isSupabaseConnection(configuredUrl);
    // node-postgres replaces the ssl object when SSL query parameters are in
    // the URL. Remove them so the pinned Supabase CA remains authoritative.
    if (supabase) {
      for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert']) parsed.searchParams.delete(key);
    }
    const connectionString = supabase ? parsed.toString() : configuredUrl;
    const pool = new pg.Pool({
      connectionString,
      max: 5,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
      ...(supabase
        ? { ssl: { ca: readFileSync(new URL('../certs/supabase-ca.crt', import.meta.url), 'utf8'), rejectUnauthorized: true } }
        : {}),
    });
    db = {
      provider: databaseProvider(),
      query: async <T = Record<string, any>>(sql: string, params?: any[]) => ({
        rows: (await pool.query(sql, params)).rows as T[],
      }),
      close: () => pool.end(),
    };
  } else {
    if (process.env.NODE_ENV === 'production')
      throw new Error('DATABASE_URL is required in production.');
    if (location !== 'memory://') await mkdir(location, { recursive: true });
    const local = new PGlite(location === 'memory://' ? undefined : location);
    await local.waitReady;
    db = { provider: 'Embedded PostgreSQL · local development', query: (sql, params) => local.query(sql, params), close: () => local.close() };
  }
  const statements = [
    'CREATE TABLE IF NOT EXISTS content (id INTEGER PRIMARY KEY, data JSONB NOT NULL, version INTEGER NOT NULL DEFAULT 1)',
    'CREATE TABLE IF NOT EXISTS admins (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, username TEXT UNIQUE, password_hash TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW())',
    'ALTER TABLE admins ADD COLUMN IF NOT EXISTS username TEXT',
    'CREATE UNIQUE INDEX IF NOT EXISTS admins_username_unique ON admins(username) WHERE username IS NOT NULL',
    'CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, admin_id TEXT REFERENCES admins(id) ON DELETE CASCADE, csrf TEXT NOT NULL, expires_at TIMESTAMPTZ NOT NULL)',
    "CREATE TABLE IF NOT EXISTS slots (id TEXT PRIMARY KEY, date TEXT NOT NULL, time TEXT NOT NULL, specialist TEXT NOT NULL DEFAULT '', enabled BOOLEAN DEFAULT TRUE, UNIQUE(date,time,specialist))",
    `CREATE TABLE IF NOT EXISTS appointments (id TEXT PRIMARY KEY, reference TEXT UNIQUE NOT NULL, treatment TEXT NOT NULL, specialist TEXT NOT NULL DEFAULT '', slot_id TEXT REFERENCES slots(id), date TEXT NOT NULL, time TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','completed','cancelled')), consent BOOLEAN NOT NULL, notification_consent BOOLEAN NOT NULL DEFAULT FALSE, idempotency_key TEXT UNIQUE NOT NULL, request_hash TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW())`,
    'CREATE TABLE IF NOT EXISTS patients (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT UNIQUE NOT NULL, email TEXT NOT NULL DEFAULT \'\', created_at TIMESTAMPTZ DEFAULT NOW(), updated_at TIMESTAMPTZ DEFAULT NOW())',
    'CREATE TABLE IF NOT EXISTS patient_notes (id TEXT PRIMARY KEY, patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE, appointment_id TEXT REFERENCES appointments(id) ON DELETE SET NULL, body TEXT NOT NULL, author TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW())',
    'CREATE TABLE IF NOT EXISTS holidays (date TEXT PRIMARY KEY, reason TEXT NOT NULL DEFAULT \'\')',
    'CREATE TABLE IF NOT EXISTS page_views (id TEXT PRIMARY KEY, visitor_id TEXT NOT NULL, path TEXT NOT NULL, source TEXT NOT NULL, device TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW())',
    "CREATE UNIQUE INDEX IF NOT EXISTS one_active_slot ON appointments(slot_id) WHERE slot_id IS NOT NULL AND status IN ('pending','confirmed')",
    "CREATE UNIQUE INDEX IF NOT EXISTS no_duplicate_request ON appointments(phone,date,time) WHERE status IN ('pending','confirmed')",
    "CREATE TABLE IF NOT EXISTS inquiries (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created_at TIMESTAMPTZ DEFAULT NOW())",
    "CREATE TABLE IF NOT EXISTS outbox (id TEXT PRIMARY KEY, appointment_id TEXT REFERENCES appointments(id) ON DELETE CASCADE, channel TEXT NOT NULL, event TEXT NOT NULL, status TEXT DEFAULT 'queued', attempts INTEGER DEFAULT 0, error TEXT DEFAULT '', created_at TIMESTAMPTZ DEFAULT NOW(), UNIQUE(appointment_id,channel,event))",
    'CREATE TABLE IF NOT EXISTS audit (id TEXT PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW())',
    'CREATE TABLE IF NOT EXISTS media_assets (id TEXT PRIMARY KEY, bytes BYTEA NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW())',
    'CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at)',
    'CREATE INDEX IF NOT EXISTS slots_date_time_idx ON slots(date,time)',
    'CREATE INDEX IF NOT EXISTS appointments_created_at_idx ON appointments(created_at DESC)',
    'CREATE INDEX IF NOT EXISTS patient_notes_patient_idx ON patient_notes(patient_id,created_at DESC)',
    'CREATE INDEX IF NOT EXISTS page_views_created_at_idx ON page_views(created_at DESC)',
    'CREATE INDEX IF NOT EXISTS page_views_visitor_created_idx ON page_views(visitor_id,created_at DESC)',
    'CREATE INDEX IF NOT EXISTS inquiries_created_at_idx ON inquiries(created_at DESC)',
    'CREATE INDEX IF NOT EXISTS outbox_status_created_at_idx ON outbox(status,created_at)',
    'CREATE INDEX IF NOT EXISTS audit_created_at_idx ON audit(created_at DESC)',
  ];
  for (const sql of statements) await db.query(sql);
  const unmatched = (await db.query<{ name: string; phone: string; email: string }>(
    'SELECT DISTINCT ON (a.phone) a.name,a.phone,a.email FROM appointments a LEFT JOIN patients p ON p.phone=a.phone WHERE p.id IS NULL ORDER BY a.phone,a.created_at DESC',
  )).rows;
  for (const patient of unmatched)
    await db.query('INSERT INTO patients(id,name,phone,email) VALUES($1,$2,$3,$4) ON CONFLICT(phone) DO NOTHING', [
      randomUUID(), patient.name, patient.phone, patient.email,
    ]);
  // Supabase exposes public-schema tables through its Data API by default. All
  // clinic data stays behind this application's authenticated Express API.
  if (useRemote && isSupabaseConnection(configuredUrl!)) {
    for (const table of appTables) {
      await db.query(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`);
      await db.query(`REVOKE ALL ON TABLE public.${table} FROM PUBLIC, anon, authenticated`);
    }
  }
  await db.query('INSERT INTO content(id,data) VALUES(1,$1::jsonb) ON CONFLICT(id) DO NOTHING', [
    JSON.stringify(initialContent),
  ]);
  // Replace only the former seeded AI assets; preserve every admin-edited image and field.
  const current = await getContent(db);
  const content = structuredClone(current.data);
  let changed = false;
  const replace = (value: string, oldPath: string, newPath: string) => {
    if (value !== oldPath) return value;
    changed = true;
    return newPath;
  };
  content.home.heroImage = replace(content.home.heroImage, '/images/care.webp', initialContent.home.heroImage);
  content.home.heroImage = replace(content.home.heroImage, '/images/stock/hero-mobility.webp', initialContent.home.heroImage);
  content.home.philosophyImage = replace(content.home.philosophyImage, '/images/studio.webp', initialContent.home.philosophyImage);
  if (content.home.heroImage === initialContent.home.heroImage && content.home.heroIllustrative) {
    content.home.heroIllustrative = false;
    changed = true;
  }
  for (const treatment of content.treatments) {
    const defaultTreatment = initialContent.treatments.find((item) => item.id === treatment.id);
    if (defaultTreatment) treatment.image = replace(treatment.image, {
      'sports-rehabilitation': '/images/movement.webp',
      'orthopedic-physiotherapy': '/images/care.webp',
      'neurological-rehabilitation': '/images/studio.webp',
      'cardiac-rehabilitation': '/images/movement.webp',
    }[treatment.id] || '', defaultTreatment.image);
  }
  for (const article of content.articles) {
    const defaultArticle = initialContent.articles.find((item) => item.id === article.id);
    if (defaultArticle) article.image = replace(article.image, article.id === 'your-first-visit' ? '/images/care.webp' : '/images/movement.webp', defaultArticle.image);
  }
  const seededGallery = new Set(['space', 'care', 'movement']);
  const oldImages = new Set(['/images/care.webp', '/images/studio.webp', '/images/movement.webp']);
  const filteredGallery = content.gallery.filter((item) => !(seededGallery.has(item.id) && oldImages.has(item.image)));
  if (filteredGallery.length !== content.gallery.length) {
    content.gallery = filteredGallery;
    changed = true;
  }
  if (changed) await db.query('UPDATE content SET data=$1::jsonb,version=version+1 WHERE id=1', [JSON.stringify(content)]);
  return db;
}
export async function getContent(db: Database): Promise<{ data: Content; version: number }> {
  return (
    await db.query<{ data: Content; version: number }>(
      'SELECT data,version FROM content WHERE id=1',
    )
  ).rows[0];
}
