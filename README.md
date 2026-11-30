# MS Physio Hub

A bespoke React/TypeScript clinic experience with an Express API, PostgreSQL storage, an appointment workflow, and an authenticated content-management workspace.

## Run locally

Requires Node.js 22 or later. From this directory:

```powershell
npm install
npm run dev
```

- Website: http://localhost:3000
- Clinic workspace: http://localhost:3000/admin
- The first local visit to `/admin` offers account creation. Choose your own email and a password of at least 12 characters. No default or shared admin password exists.
- With `DATABASE_URL`, the frontend and admin panel use the Express API backed by that PostgreSQL database. This workspace is configured for Supabase through the ignored `.env` file.
- Without `DATABASE_URL`, development uses **persistent embedded PostgreSQL through PGlite**, stored in `.data/postgres`. Restarting the application retains your records.
- Never run two application processes against the same embedded database directory. Tests use a separate in-memory database.

## Supabase database

1. In your Supabase project, choose **Connect → Session pooler** and copy its PostgreSQL URI (port 5432). Put it in the ignored `.env` file as `DATABASE_URL=...`; replace the password placeholder with your database password and percent-encode reserved characters. Do not put credentials in `.env.example` or any `VITE_` variable.
2. Run `npm run db:check`. Startup creates the nine clinic tables if missing: `content`, `admins`, `sessions`, `slots`, `appointments`, `inquiries`, `outbox`, `audit`, and `media_assets`. The reproducible SQL is in `supabase/migrations/202611290001_initial.sql`.
3. The tables have Row Level Security enabled and no direct `anon` or `authenticated` Data API grants. The browser uses the Express API, which handles public content filtering, appointment validation, and admin authentication. The private PostgreSQL URI stays on the server.
4. The session pooler uses Supabase's CA. The app verifies TLS with the bundled public certificate in `certs/supabase-ca.crt`; see `certs/README.md` for its source and fingerprint. Do not disable certificate verification.
5. Open `/admin` on this computer to create the first administrator account. The previous local database had no admin accounts. For production, use `npm run admin:create` with the production environment.

The existing edited homepage, services, journal, and settings content was migrated from local PGlite to Supabase at content version 3. No local admin, appointment, inquiry, or notification records were present. `npm run db:migrate:local-content` is a guarded one-time command for a fresh Supabase content row; it refuses to overwrite edited remote content or ignore local private records. Tests always use a disposable in-memory database, even when `.env` points to Supabase.

New admin image uploads are optimized to WebP and stored in `media_assets`, then served by the Express API. Existing legacy files under `public/images/uploads` can still be served as a fallback. The bundled stock photographs remain normal static site assets.

## What is implemented

- Responsive editorial homepage, locally hosted licensed professional photography, custom identity, animated navigation, reduced-motion support, treatment detail pages, and specialist profiles.
- Ten-area front/back body selector, gallery lightbox with focus trapping, recovery journey, journal articles, FAQs, inquiries, opt-in Google Maps, click-to-call, and WhatsApp contact links.
- Six-step appointment requests: treatment, specialist, date, time, patient details, review, reference, and explicit pending status.
- Clinic-published availability. If none is published, patients can submit a **preferred date/time**, clearly distinguished from a real slot.
- Database-enforced prevention of duplicate active slots and duplicate phone/date/time requests; idempotency keys prevent repeated submissions.
- Admin overview with real request counts, appointments, status management, slot assignment, availability, inquiries, specialists, treatments, homepage, image uploads, gallery, journal, patient stories, FAQs, SEO, hours, notifications, and clinic settings.
- Password hashing with scrypt, hashed expiring sessions, HttpOnly/SameSite cookies, secure production cookies, CSRF tokens, origin checks, request limits, input validation, content-edit version checks, and audit events.
- Notification outbox with optional SMTP email and WhatsApp template delivery, opt-in handling, retries, and visible delivery status.
- Concierge works without credentials as a clinic guide. An optional AI provider classifies administrative questions into vetted answers; arbitrary AI medical advice is never displayed.
- Production route-specific title/description/Open Graph metadata, canonical links, sitemap, robots rules, and clinic structured data.

## Clinic setup

1. Create your administrator account at `/admin` on this computer.
2. Review Website settings and Clinic timings. Unverified hours are intentionally not invented.
3. Add real specialist profiles. Mark credentials verified before publishing. Add their treatment IDs to limit which pathways they support.
4. Replace illustrative imagery using Gallery/Homepage/Treatment image uploads or HTTPS image URLs. Uploads are optimized to WebP, resized, and stripped of source metadata.
5. Add genuine patient stories only after verifying their source and obtaining permission. No reviews, ratings, credentials, patient counts, or success statistics are seeded.
6. Publish dated appointment times under Availability. Each slot has capacity for one active request. Clinic-guided slots form a separate shared scheduling resource from named specialist slots; publish them only when staff capacity exists.
7. Review pending requests under Appointments. Preference requests must be assigned a published slot before they can be confirmed. Cancelling a request releases its reserved slot.

## Deploy to Render

Deploy **one Node web service**. Express serves the built React frontend and all `/api` routes on Render's `PORT`; a separate frontend service is unnecessary. The server binds to `0.0.0.0` in production and uses HTTPS `RENDER_EXTERNAL_URL` as `SITE_URL` unless you set a custom-domain URL. Do not deploy only `dist/`.

Push this application directory to a private Git repository, then either create a Render Blueprint from `render.yaml` or create a **Web Service** with these settings:

| Setting | Value |
| --- | --- |
| Runtime | Node |
| Root Directory | Leave blank if this application is the repository root; use `ms-physio-hub` if the repository root is `Clinic_website` |
| Build Command | `npm ci --include=dev && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

The Blueprint file assumes this application is the repository root. The build includes TypeScript and Vite; `npm start` runs one Express process that serves both the API and the built website. The Blueprint sets `NODE_VERSION=24.13.1` (also recorded in `.node-version`); set that variable yourself for a manual service. Render supplies `PORT`, `NODE_ENV=production`, and `RENDER_EXTERNAL_URL`. Do not set `HOST` or `PORT` manually on Render.

Set these **environment variables** in Render's service dashboard (never commit `.env`):

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Your Supabase **Session pooler** PostgreSQL URI, with the real password substituted. This is the same server-side value used in the local ignored `.env`. |
| `SESSION_SECRET` | At least 32 random characters. The Blueprint generates this automatically; for a manual service, generate it with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Keep it stable after launch. |
| `TRUST_PROXY` | `1` for Render's HTTPS proxy. The Blueprint sets this automatically. |
| `SITE_URL` | Optional on Render. Set `https://your-domain.example` once the custom domain is connected; otherwise the app uses `RENDER_EXTERNAL_URL`. |

The app refuses production startup without a secure session secret, HTTPS public URL, and database connection. It creates the nine database tables and indexes on startup if missing, so the database role must have schema creation rights. The Supabase connection uses the bundled CA certificate and verifies TLS. Use a **single service instance** because the notification worker runs in the web process.

Before the first production admin login, run `npm run admin:create` locally with the same `DATABASE_URL` in the ignored `.env`, or from a Render Shell with the service environment. It prompts for an email and hidden password. The public production site does not offer first-account creation. Configure SMTP, WhatsApp, and concierge variables only if those integrations are needed; their names and behavior are listed below.

After deployment, open the Render URL and check `/api/health`, the homepage, `/book`, and `/admin`. Set or verify the public URL under Admin → SEO. Configure managed PostgreSQL backups and retention. Render free web services can sleep when idle, so use an always-on service for live clinic appointment traffic. HTTPS is required for secure admin cookies.

For a non-Render production host, set `NODE_ENV=production`, `DATABASE_URL`, HTTPS `SITE_URL`, and `SESSION_SECRET`, then run the same build and start commands. A Dockerfile is included. If exactly one trusted reverse proxy fronts the app, set `TRUST_PROXY=1`; otherwise configure proxy trust for that infrastructure before relying on forwarded client IPs.

## Integrations

Set secrets on the server, restart it, and enable channels in Admin → Notifications & AI. The dashboard reports **credential presence**, not verified delivery. No third-party messages were sent during development or tests.

- **Email:** `SMTP_HOST`, `SMTP_PORT` (587 by default; 465 enables implicit TLS), optional `SMTP_USER`/`SMTP_PASSWORD`, `SMTP_FROM`, and `CLINIC_NOTIFICATION_EMAIL`. References and status go to the clinic; opted-in patients with an email can receive them too. Test your provider’s sender verification and delivery before launch.
- **WhatsApp:** `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_NAME`, and `WHATSAPP_LANGUAGE` (`en` by default). Requires an approved template with two body text parameters: reference and status. Uses Meta’s versioned Graph API. Only opted-in patients receive messages. [Meta template documentation](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/overview).
- **AI concierge:** `CONCIERGE_API_KEY`, optional `CONCIERGE_API_URL` (an HTTPS OpenAI-compatible chat completion endpoint), and `CONCIERGE_MODEL`. The model selects a restricted intent; only server-approved administrative copy is returned. The basic clinic guide remains available without an AI provider.
- Notification processing runs every 30 seconds, retries failed attempts up to three times, and exposes failures/retry controls in admin. A missing configuration leaves messages queued; it is never shown as successful delivery.

## Verification

```powershell
npm test
npm run build
```

Integration tests exercise auth, CSRF, cross-site rejection, concurrent booking conflicts, idempotency, invalid dates, publishing constraints, stale content writes, inquiries, concierge boundaries, and logout. They use a disposable in-memory PostgreSQL database and never modify clinic data.

For isolated browser QA, build first, then run `npx tsx scripts/qa-preview.ts`. It serves the production bundle on port 3001 using an in-memory database with a test-only account defined in that fixture. It never uses the clinic database, never enables notifications, and must not be used as a deployment entry point.

## Assets and content

The website uses ten distinct licensed Pexels photographs, optimized into locally hosted WebP assets with 720px responsive variants. Sources, license, and placement are recorded in `ASSETS.md`. The clinic gallery and specialist portraits remain empty until genuine client-provided photographs are verified.

The first-visit journal links to the [NHS physiotherapy overview](https://www.nhs.uk/tests-and-treatments/physiotherapy/) as further reading. Content is general orientation, not diagnosis, an exercise prescription, or a promise of medical outcomes. The clinic should review all copy before a public launch.
