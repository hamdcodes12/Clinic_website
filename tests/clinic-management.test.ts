import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { SMTPServer } from 'smtp-server';
import { openDatabase } from '../server/db.js';
import { createApp } from '../server/app.js';
import { hashPassword } from '../server/auth.js';
import { processOutbox } from '../server/notifications.js';
import { readBackup, restoreBackup } from '../server/backup.js';
import sharp from 'sharp';

test('clinic management workflow uses persistent API records and protected documents', async () => {
  const db = await openDatabase('memory://');
  const server = await new Promise<Server>((resolve) => {
    const app = createApp(db);
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const base = `http://localhost:${(server.address() as any).port}`;
  const originalFetch = globalThis.fetch;
  const originalEnv = Object.fromEntries(
    [
      'SMTP_HOST',
      'SMTP_PORT',
      'SMTP_FROM',
      'CLINIC_NOTIFICATION_EMAIL',
      'WHATSAPP_TOKEN',
      'WHATSAPP_PHONE_NUMBER_ID',
      'WHATSAPP_TEMPLATE_NAME',
    ].map((key) => [key, process.env[key]]),
  );
  let cookie = '',
    csrf = '';
  let streamAbort: AbortController | null = null;
  let smtp: SMTPServer | null = null;
  async function request(
    path: string,
    method = 'GET',
    body?: unknown,
    authenticated = false,
    extra: Record<string, string> = {},
  ) {
    const response = await originalFetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(authenticated ? { cookie, 'x-csrf-token': csrf } : {}),
        ...extra,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const data = response.status === 204 ? null : await response.json();
    return { response, data };
  }
  try {
    await db.query('INSERT INTO admins(id,email,username,password_hash) VALUES($1,$2,$3,$4)', [
      randomUUID(),
      'admin@example.com',
      'admin',
      await hashPassword('admin123'),
    ]);
    assert.equal((await request('/api/admin/overview')).response.status, 401);
    const login = await request('/api/auth/login', 'POST', {
      username: 'admin',
      password: 'admin123',
    });
    assert.equal(login.response.status, 200);
    cookie = login.response.headers.get('set-cookie')!.split(';')[0];
    csrf = login.data.csrf;
    assert.equal(
      (await request('/api/admin/patients', 'GET', undefined, true, { 'x-csrf-token': '' }))
        .response.status,
      200,
    );

    const content = await request('/api/admin/content', 'GET', undefined, true);
    content.data.data.notifications.emailEnabled = true;
    content.data.data.notifications.whatsappEnabled = true;
    assert.equal(
      (await request('/api/admin/content', 'PUT', content.data, true)).response.status,
      200,
    );

    const receivedMail: string[] = [];
    smtp = new SMTPServer({
      authOptional: true,
      disabledCommands: ['STARTTLS'],
      onData(stream, _session, callback) {
        let message = '';
        stream.on('data', (chunk) => {
          message += chunk.toString();
        });
        stream.on('end', () => {
          receivedMail.push(message);
          callback();
        });
      },
    });
    await new Promise<void>((resolve) => smtp!.listen(0, '127.0.0.1', resolve));
    const smtpPort = (smtp.server.address() as any).port;
    process.env.SMTP_HOST = '127.0.0.1';
    process.env.SMTP_PORT = String(smtpPort);
    process.env.SMTP_FROM = 'clinic@example.com';
    process.env.CLINIC_NOTIFICATION_EMAIL = 'desk@example.com';
    process.env.WHATSAPP_TOKEN = 'test-token';
    process.env.WHATSAPP_PHONE_NUMBER_ID = '12345';
    process.env.WHATSAPP_TEMPLATE_NAME = 'appointment_update';
    const whatsappRequests: any[] = [];
    globalThis.fetch = (async (input: any, init?: any) => {
      if (String(input).startsWith('https://graph.facebook.com/')) {
        whatsappRequests.push(JSON.parse(init.body));
        return new Response('{}', { status: 200 });
      }
      return originalFetch(input, init);
    }) as typeof fetch;

    const day = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
    const slotResult = await request(
      '/api/admin/slots',
      'POST',
      { date: day, times: ['10:00'], specialist: '' },
      true,
    );
    assert.equal(slotResult.response.status, 201);
    const available = await request('/api/availability');
    const slot = available.data.find((item: any) => item.date === day);
    assert.ok(slot);

    streamAbort = new AbortController();
    const events = await originalFetch(base + '/api/admin/events', {
      headers: { cookie },
      signal: streamAbort.signal,
    });
    assert.equal(events.status, 200);
    const reader = events.body!.getReader();
    await reader.read();

    const idempotencyKey = randomUUID();
    const bookingBody = {
      treatment: 'orthopedic-physiotherapy',
      specialist: '',
      slotId: slot.id,
      preferredDate: day,
      preferredTime: '10:00',
      name: 'Clinic Test Patient',
      phone: '9999900011',
      email: 'patient@example.com',
      consent: true,
      notificationConsent: true,
      idempotencyKey,
    };
    const booked = await request('/api/appointments', 'POST', bookingBody);
    assert.equal(booked.response.status, 201);
    assert.equal(
      (await request(`/api/admin/slots/${slot.id}`, 'PATCH', { enabled: false }, true)).response
        .status,
      409,
    );
    assert.match(booked.data.reference, /^MS-[A-F0-9]{10}$/);
    const event = new TextDecoder().decode((await reader.read()).value);
    assert.match(event, new RegExp(booked.data.reference));
    streamAbort.abort();
    streamAbort = null;
    const duplicate = await request('/api/appointments', 'POST', {
      ...bookingBody,
      idempotencyKey: randomUUID(),
    });
    assert.equal(duplicate.response.status, 409);

    const overview = await request('/api/admin/overview', 'GET', undefined, true);
    assert.equal(overview.data.stats.totalBookings, 1);
    assert.equal(overview.data.stats.totalPatients, 1);
    assert.equal(overview.data.stats.pendingBookings, 1);
    assert.equal(
      overview.data.monthlyBookings.reduce((sum: number, item: any) => sum + item.count, 0),
      1,
    );
    assert.equal(overview.data.appointments[0].name, 'Clinic Test Patient');
    const appointmentId = overview.data.appointments[0].id;
    const searched = await request(
      `/api/admin/appointments?search=${booked.data.reference}`,
      'GET',
      undefined,
      true,
    );
    assert.equal(searched.data.total, 1);
    assert.equal(searched.data.rows[0].id, appointmentId);

    assert.equal(
      (await request(`/api/admin/appointments/${appointmentId}/pdf`)).response.status,
      401,
    );
    const wrongDocument = await request(`/api/appointments/${booked.data.reference}/pdf`, 'POST', {
      idempotencyKey: randomUUID(),
    });
    assert.equal(wrongDocument.response.status, 404);
    const receipt = await originalFetch(base + `/api/appointments/${booked.data.reference}/pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idempotencyKey }),
    });
    const pdf = Buffer.from(await receipt.arrayBuffer());
    assert.equal(receipt.status, 200);
    assert.equal(receipt.headers.get('content-type'), 'application/pdf');
    assert.equal(pdf.toString('ascii', 0, 5), '%PDF-');
    assert.ok(pdf.length > 2000);
    const adminPdf = await originalFetch(base + `/api/admin/appointments/${appointmentId}/pdf`, {
      headers: { cookie },
    });
    assert.equal(adminPdf.status, 200);

    await processOutbox(db);
    assert.equal(receivedMail.length, 1);
    assert.match(receivedMail[0], new RegExp(booked.data.reference));
    assert.equal(whatsappRequests.length, 1);
    assert.equal(
      whatsappRequests[0].template.components[0].parameters[0].text,
      booked.data.reference,
    );
    const delivery = await request('/api/admin/overview', 'GET', undefined, true);
    assert.ok(delivery.data.notifications.every((entry: any) => entry.status === 'sent'));
    assert.equal(
      (
        await request(
          `/api/admin/appointments/${appointmentId}`,
          'PATCH',
          { status: 'confirmed' },
          true,
        )
      ).response.status,
      200,
    );
    await processOutbox(db);
    assert.equal(receivedMail.length, 2);
    assert.match(receivedMail[1], /Current status: confirmed/);
    assert.equal(whatsappRequests.length, 2);
    assert.equal(
      (
        await request(
          '/api/admin/slots',
          'POST',
          { date: day, times: ['11:00'], specialist: '' },
          true,
        )
      ).response.status,
      201,
    );
    const laterSlot = (await request('/api/availability')).data.find(
      (item: any) => item.time === '11:00',
    );
    assert.equal(
      (
        await request(
          `/api/admin/appointments/${appointmentId}/slot`,
          'PATCH',
          { slotId: laterSlot.id },
          true,
        )
      ).response.status,
      200,
    );
    const rescheduled = await request('/api/admin/overview', 'GET', undefined, true);
    assert.equal(rescheduled.data.appointments[0].time, '11:00');
    assert.equal(rescheduled.data.appointments[0].status, 'pending');
    assert.ok((await request('/api/availability')).data.some((item: any) => item.id === slot.id));
    await processOutbox(db);
    assert.equal(receivedMail.length, 3);
    assert.equal(
      (
        await request(
          `/api/admin/appointments/${appointmentId}`,
          'PATCH',
          { status: 'confirmed' },
          true,
        )
      ).response.status,
      200,
    );
    await processOutbox(db);
    assert.equal(receivedMail.length, 4);
    assert.equal(whatsappRequests.length, 4);

    const patients = await request(
      '/api/admin/patients?search=Clinic%20Test',
      'GET',
      undefined,
      true,
    );
    assert.equal(patients.data.total, 1);
    const patientId = patients.data.rows[0].id;
    let patient = await request(`/api/admin/patients/${patientId}`, 'GET', undefined, true);
    assert.equal(patient.data.appointments[0].reference, booked.data.reference);
    const deniedNote = await request(`/api/admin/patients/${patientId}/notes`, 'POST', {
      body: 'Private care note',
    });
    assert.equal(deniedNote.response.status, 401);
    const note = await request(
      `/api/admin/patients/${patientId}/notes`,
      'POST',
      { body: 'Initial assessment recorded.', appointmentId },
      true,
    );
    assert.equal(note.response.status, 201);
    patient = await request(`/api/admin/patients/${patientId}`, 'GET', undefined, true);
    assert.equal(patient.data.notes[0].body, 'Initial assessment recorded.');
    assert.equal(
      (
        await request(
          `/api/admin/patients/${patientId}`,
          'PATCH',
          { name: 'Updated Patient', email: 'updated@example.com' },
          true,
        )
      ).response.status,
      200,
    );

    const analytics = await request(
      '/api/analytics/pageview',
      'POST',
      { visitorId: randomUUID(), path: '/book', referrer: 'https://search.example/results' },
      false,
      { 'User-Agent': 'Test Mobile' },
    );
    assert.equal(analytics.response.status, 204);
    const monitoring = await request('/api/admin/monitoring', 'GET', undefined, true);
    assert.equal(monitoring.data.liveVisitors, 1);
    assert.equal(monitoring.data.pageViews, 1);
    assert.equal(monitoring.data.sources[0].label, 'search.example');
    assert.equal(monitoring.data.pages[0].label, '/book');
    assert.equal(monitoring.data.devices[0].label, 'Mobile');
    assert.equal(
      (
        await request('/api/analytics/pageview', 'POST', {
          visitorId: randomUUID(),
          path: '/admin',
        })
      ).response.status,
      204,
    );
    assert.equal(
      (await request('/api/admin/monitoring', 'GET', undefined, true)).data.pageViews,
      1,
    );

    const holidayDay = new Date(Date.now() + 11 * 86400000).toISOString().slice(0, 10);
    assert.equal(
      (await request('/api/admin/holidays', 'POST', { date: day, reason: 'Closed' }, true)).response
        .status,
      409,
    );
    assert.equal(
      (
        await request(
          '/api/admin/holidays',
          'POST',
          { date: holidayDay, reason: 'Clinic holiday' },
          true,
        )
      ).response.status,
      201,
    );
    assert.equal(
      (await request('/api/admin/slots', 'POST', { date: holidayDay, times: ['10:00'] }, true))
        .response.status,
      409,
    );
    assert.equal(
      (
        await request('/api/appointments', 'POST', {
          ...bookingBody,
          slotId: undefined,
          preferredDate: holidayDay,
          idempotencyKey: randomUUID(),
        })
      ).response.status,
      409,
    );
    assert.equal(
      (await request(`/api/admin/holidays/${holidayDay}`, 'DELETE', undefined, true)).response
        .status,
      200,
    );
    assert.equal(
      (await request(`/api/admin/inquiries/${randomUUID()}`, 'PATCH', { status: 'closed' }, true))
        .response.status,
      404,
    );
    assert.equal(
      (await request(`/api/admin/slots/${randomUUID()}`, 'PATCH', { enabled: false }, true))
        .response.status,
      404,
    );
    assert.equal(
      (await request(`/api/admin/notifications/${randomUUID()}/retry`, 'POST', {}, true)).response
        .status,
      404,
    );

    const image = await sharp({
      create: { width: 4, height: 4, channels: 3, background: '#888888' },
    })
      .png()
      .toBuffer();
    assert.equal(
      (await request('/api/admin/uploads', 'POST', { data: image.toString('base64') }, true))
        .response.status,
      201,
    );
    assert.equal(
      (await request('/api/admin/backup', 'POST', { passphrase: 'strong-test-passphrase' }))
        .response.status,
      401,
    );
    const backupResponse = await originalFetch(base + '/api/admin/backup', {
      method: 'POST',
      headers: { cookie, 'x-csrf-token': csrf, 'Content-Type': 'application/json' },
      body: JSON.stringify({ passphrase: 'strong-test-passphrase' }),
    });
    assert.equal(backupResponse.status, 200);
    const backupBytes = Buffer.from(await backupResponse.arrayBuffer());
    assert.equal(backupBytes.includes(Buffer.from('Clinic Test Patient')), false);
    assert.throws(() => readBackup(backupBytes, 'wrong-passphrase'));
    const decoded = readBackup(backupBytes, 'strong-test-passphrase');
    assert.equal(decoded.tables.appointments.length, 1);
    assert.equal(decoded.tables.patient_notes.length, 1);
    assert.equal(decoded.tables.media_assets.length, 1);
    const restored = await openDatabase('memory://');
    try {
      await restoreBackup(restored, decoded);
      assert.equal(
        (await restored.query('SELECT COUNT(*)::int AS count FROM appointments')).rows[0].count,
        1,
      );
      assert.equal(
        (await restored.query('SELECT COUNT(*)::int AS count FROM patient_notes')).rows[0].count,
        1,
      );
      assert.equal(
        (await restored.query('SELECT COUNT(*)::int AS count FROM media_assets')).rows[0].count,
        1,
      );
    } finally {
      await restored.close();
    }

    assert.equal(
      (
        await request(
          '/api/admin/password',
          'PUT',
          { currentPassword: 'wrong', newPassword: 'changed-admin123' },
          true,
        )
      ).response.status,
      403,
    );
    assert.equal(
      (
        await request(
          '/api/admin/profile',
          'PATCH',
          { username: 'manager', email: 'manager@example.com' },
          true,
        )
      ).response.status,
      200,
    );
    assert.equal(
      (
        await request(
          '/api/admin/password',
          'PUT',
          { currentPassword: 'admin123', newPassword: 'changed-admin123' },
          true,
        )
      ).response.status,
      200,
    );
    assert.equal(
      (await request('/api/auth/login', 'POST', { username: 'manager', password: 'admin123' }))
        .response.status,
      401,
    );
    assert.equal(
      (
        await request('/api/auth/login', 'POST', {
          username: 'manager',
          password: 'changed-admin123',
        })
      ).response.status,
      200,
    );
  } finally {
    streamAbort?.abort();
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    if (smtp) await new Promise<void>((resolve) => smtp!.close(resolve));
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await db.close();
  }
});
