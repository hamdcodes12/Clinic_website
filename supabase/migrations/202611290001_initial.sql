-- MS Physio Hub: server-owned PostgreSQL schema for Supabase.
-- Apply through Supabase migrations or the SQL editor. The Node server also
-- creates these tables on startup when DATABASE_URL is configured.
BEGIN;

CREATE TABLE IF NOT EXISTS public.content (
  id INTEGER PRIMARY KEY,
  data JSONB NOT NULL,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS public.admins (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  username TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS username TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS admins_username_unique ON public.admins(username) WHERE username IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.sessions (
  id TEXT PRIMARY KEY,
  admin_id TEXT REFERENCES public.admins(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.slots (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  specialist TEXT NOT NULL DEFAULT '',
  enabled BOOLEAN DEFAULT TRUE,
  UNIQUE(date, time, specialist)
);

CREATE TABLE IF NOT EXISTS public.appointments (
  id TEXT PRIMARY KEY,
  reference TEXT UNIQUE NOT NULL,
  treatment TEXT NOT NULL,
  specialist TEXT NOT NULL DEFAULT '',
  slot_id TEXT REFERENCES public.slots(id),
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  consent BOOLEAN NOT NULL,
  notification_consent BOOLEAN NOT NULL DEFAULT FALSE,
  idempotency_key TEXT UNIQUE NOT NULL,
  request_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS one_active_slot
  ON public.appointments(slot_id)
  WHERE slot_id IS NOT NULL AND status IN ('pending', 'confirmed');
CREATE UNIQUE INDEX IF NOT EXISTS no_duplicate_request
  ON public.appointments(phone, date, time)
  WHERE status IN ('pending', 'confirmed');

CREATE TABLE IF NOT EXISTS public.patients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.patient_notes (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  appointment_id TEXT REFERENCES public.appointments(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  author TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.holidays (
  date TEXT PRIMARY KEY,
  reason TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.page_views (
  id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL,
  path TEXT NOT NULL,
  source TEXT NOT NULL,
  device TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.inquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.outbox (
  id TEXT PRIMARY KEY,
  appointment_id TEXT REFERENCES public.appointments(id) ON DELETE CASCADE,
  channel TEXT NOT NULL,
  event TEXT NOT NULL,
  status TEXT DEFAULT 'queued',
  attempts INTEGER DEFAULT 0,
  error TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(appointment_id, channel, event)
);

CREATE TABLE IF NOT EXISTS public.audit (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.media_assets (
  id TEXT PRIMARY KEY,
  bytes BYTEA NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON public.sessions(expires_at);
CREATE INDEX IF NOT EXISTS slots_date_time_idx ON public.slots(date, time);
CREATE INDEX IF NOT EXISTS appointments_created_at_idx ON public.appointments(created_at DESC);
CREATE INDEX IF NOT EXISTS patient_notes_patient_idx ON public.patient_notes(patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS page_views_created_at_idx ON public.page_views(created_at DESC);
CREATE INDEX IF NOT EXISTS page_views_visitor_created_idx ON public.page_views(visitor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS inquiries_created_at_idx ON public.inquiries(created_at DESC);
CREATE INDEX IF NOT EXISTS outbox_status_created_at_idx ON public.outbox(status, created_at);
CREATE INDEX IF NOT EXISTS audit_created_at_idx ON public.audit(created_at DESC);

-- The browser calls the Express API. Supabase Data API roles get no direct
-- access to patient, admin, or CMS tables. The server uses the private
-- PostgreSQL connection string and enforces its own admin authentication.
ALTER TABLE public.content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.content, public.admins, public.sessions,
  public.slots, public.appointments, public.patients, public.patient_notes,
  public.holidays, public.page_views, public.inquiries, public.outbox,
  public.audit, public.media_assets FROM PUBLIC, anon, authenticated;

COMMIT;
