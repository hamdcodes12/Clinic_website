import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { openDatabase, type Database } from '../server/db.js';
import { createApp } from '../server/app.js';
import { isFuture } from '../shared/validation.js';
import sharp from 'sharp';
let db: Database,
  server: Server,
  base: string,
  cookie = '',
  csrf = '',
  slotId = '',
  appointmentId = '';
const day = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
before(async () => {
  db = await openDatabase('memory://');
  const app = createApp(db);
  server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  base = `http://localhost:${(server.address() as any).port}`;
});
after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await db.close();
});
async function request(
  path: string,
  method = 'GET',
  body?: unknown,
  auth = false,
  headers: Record<string, string> = {},
) {
  const response = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(auth ? { cookie, 'x-csrf-token': csrf } : {}),
      ...headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return { response, data: await response.json() };
}
function booking(overrides = {}) {
  return {
    treatment: 'orthopedic-physiotherapy',
    specialist: '',
    preferredDate: day,
    preferredTime: '10:00',
    name: 'Integration Test',
    phone: '9999900001',
    email: '',
    consent: true,
    notificationConsent: false,
    idempotencyKey: randomUUID(),
    ...overrides,
  };
}
test('public content contains no invented people, reviews, hours, or private notification configuration', async () => {
  const { data } = await request('/api/content');
  assert.equal(data.specialists.length, 0);
  assert.equal(data.reviews.length, 0);
  assert.equal(data.notifications, undefined);
  assert.match(data.clinic.hours, /contact/);
});
test('private endpoints deny anonymous access', async () => {
  const { response } = await request('/api/admin/overview');
  assert.equal(response.status, 401);
});
test('local setup creates one admin and cannot be repeated', async () => {
  let r = await request('/api/auth/setup', 'POST', {
    email: 'test@example.com',
    password: 'integration-test-password-2026',
  });
  assert.equal(r.response.status, 201);
  r = await request('/api/auth/setup', 'POST', {
    email: 'other@example.com',
    password: 'integration-test-password-2026',
  });
  assert.equal(r.response.status, 409);
});
test('login uses HTTP-only SameSite cookies and CSRF protection', async () => {
  const r = await request('/api/auth/login', 'POST', {
    email: 'test@example.com',
    password: 'integration-test-password-2026',
  });
  assert.equal(r.response.status, 200);
  const header = r.response.headers.get('set-cookie')!;
  assert.match(header, /HttpOnly/);
  assert.match(header, /SameSite=Strict/);
  cookie = header.split(';')[0];
  csrf = r.data.csrf;
  const denied = await request(
    '/api/admin/slots',
    'POST',
    { date: day, times: ['10:00'], specialist: '' },
    false,
    { cookie },
  );
  assert.equal(denied.response.status, 403);
});
test('admin uploads are optimized and served from the database', async () => {
  const png = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#666666' } })
    .png().toBuffer();
  const uploaded = await request('/api/admin/uploads', 'POST', { data: png.toString('base64') }, true);
  assert.equal(uploaded.response.status, 201);
  assert.match(uploaded.data.url, /^\/images\/uploads\/[a-f0-9-]{36}\.webp$/);
  const stored = await db.query('SELECT bytes FROM media_assets WHERE id=$1', [uploaded.data.url.split('/').pop()]);
  assert.equal(stored.rows.length, 1);
  const served = await fetch(base + uploaded.data.url);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get('content-type'), 'image/webp');
  assert.equal(Buffer.from(await served.arrayBuffer()).toString('ascii', 0, 4), 'RIFF');
});
test('cross-site writes are rejected', async () => {
  const { response } = await request(
    '/api/inquiries',
    'POST',
    { name: 'Test', phone: '9999900001', message: 'A question', consent: true },
    false,
    { Origin: 'https://unrelated.example' },
  );
  assert.equal(response.status, 403);
});
test('no availability is fabricated; admin-published slots become bookable', async () => {
  const before = await request('/api/availability');
  assert.equal(before.data.length, 0);
  const r = await request(
    '/api/admin/slots',
    'POST',
    { date: day, times: ['10:00', '11:00'], specialist: '' },
    true,
  );
  assert.equal(r.response.status, 201);
  const available = await request('/api/availability');
  assert.equal(available.data.length, 2);
  slotId = available.data.find((s: any) => s.time === '10:00').id;
});
test('booking requires valid consent, service, and future date', async () => {
  const badConsent = await request('/api/appointments', 'POST', booking({ consent: false }));
  assert.equal(badConsent.response.status, 400);
  const badTreatment = await request(
    '/api/appointments',
    'POST',
    booking({ treatment: 'unpublished' }),
  );
  assert.equal(badTreatment.response.status, 400);
  const past = await request('/api/appointments', 'POST', booking({ preferredDate: '2020-01-01' }));
  assert.equal(past.response.status, 400);
  assert.equal(isFuture('2099-02-30', '10:00'), false);
});
test('concurrent requests cannot reserve the same slot twice', async () => {
  const attempts = await Promise.all([
    request('/api/appointments', 'POST', booking({ slotId })),
    request('/api/appointments', 'POST', booking({ slotId, phone: '9999900002' })),
  ]);
  assert.deepEqual(attempts.map((r) => r.response.status).sort(), [201, 409]);
  const available = await request('/api/availability');
  assert.equal(
    available.data.some((s: any) => s.id === slotId),
    false,
  );
  const overview = await request('/api/admin/overview', 'GET', undefined, true);
  appointmentId = overview.data.appointments[0].id;
});
test('idempotent preference requests return the same reference without duplicating records', async () => {
  const body = booking({ preferredTime: '14:00' });
  const first = await request('/api/appointments', 'POST', body);
  const second = await request('/api/appointments', 'POST', body);
  assert.equal(first.response.status, 201);
  assert.equal(second.response.status, 200);
  assert.equal(first.data.reference, second.data.reference);
  assert.equal(first.data.status, 'pending');
  const altered = await request('/api/appointments', 'POST', { ...body, name: 'Changed' });
  assert.equal(altered.response.status, 409);
  const duplicate = await request('/api/appointments', 'POST', {
    ...body,
    idempotencyKey: randomUUID(),
  });
  assert.equal(duplicate.response.status, 409);
});
test('preference requests cannot be confirmed without a slot; cancelled slots reopen', async () => {
  let overview = await request('/api/admin/overview', 'GET', undefined, true);
  const preference = overview.data.appointments.find((a: any) => !a.slot_id);
  const denied = await request(
    `/api/admin/appointments/${preference.id}`,
    'PATCH',
    { status: 'confirmed' },
    true,
  );
  assert.equal(denied.response.status, 400);
  const cancelled = await request(
    `/api/admin/appointments/${appointmentId}`,
    'PATCH',
    { status: 'cancelled' },
    true,
  );
  assert.equal(cancelled.response.status, 200);
  const available = await request('/api/availability');
  assert.equal(
    available.data.some((s: any) => s.id === slotId),
    true,
  );
});
test('content editor enforces verification and optimistic concurrency', async () => {
  const c = await request('/api/admin/content', 'GET', undefined, true);
  let data = structuredClone(c.data.data);
  data.specialists = [
    {
      id: 'draft-person',
      name: 'Unverified draft',
      role: '',
      qualifications: '',
      bio: '',
      image: '',
      treatments: [],
      verified: false,
      published: true,
    },
  ];
  const invalid = await request(
    '/api/admin/content',
    'PUT',
    { data, version: c.data.version },
    true,
  );
  assert.equal(invalid.response.status, 400);
  data = structuredClone(c.data.data);
  data.home.headline = 'An edited headline.';
  const saved = await request('/api/admin/content', 'PUT', { data, version: c.data.version }, true);
  assert.equal(saved.response.status, 200);
  const stale = await request('/api/admin/content', 'PUT', { data, version: c.data.version }, true);
  assert.equal(stale.response.status, 409);
  const publicContent = await request('/api/content');
  assert.equal(publicContent.data.home.headline, 'An edited headline.');
});
test('inquiries persist and can be erased by authenticated admin', async () => {
  const result = await request('/api/inquiries', 'POST', {
    name: 'Test Inquiry',
    phone: '9999900001',
    message: 'Please tell me about appointment fees.',
    consent: true,
  });
  assert.equal(result.response.status, 201);
  const o = await request('/api/admin/overview', 'GET', undefined, true);
  assert.equal(o.data.inquiries.length, 1);
  const deleted = await request(
    `/api/admin/inquiries/${o.data.inquiries[0].id}`,
    'DELETE',
    undefined,
    true,
  );
  assert.equal(deleted.response.status, 200);
});
test('concierge declines diagnosis and provides known clinic information', async () => {
  const medical = await request('/api/concierge', 'POST', { message: 'Diagnose my knee pain' });
  assert.match(medical.data.reply, /cannot assess symptoms/);
  const location = await request('/api/concierge', 'POST', { message: 'Where is the clinic?' });
  assert.match(location.data.reply, /Sector 93/);
});
test('logout invalidates the session', async () => {
  const r = await request('/api/auth/logout', 'POST', {}, true);
  assert.equal(r.response.status, 200);
  const denied = await request('/api/admin/overview', 'GET', undefined, true);
  assert.equal(denied.response.status, 401);
});
