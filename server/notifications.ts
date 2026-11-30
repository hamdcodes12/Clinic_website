import { randomUUID } from 'node:crypto';
import nodemailer from 'nodemailer';
import type { Database } from './db.js';
import { getContent } from './db.js';
export function integrationStatus() {
  return {
    email: Boolean(
      process.env.SMTP_HOST && process.env.SMTP_FROM && process.env.CLINIC_NOTIFICATION_EMAIL,
    ),
    whatsapp: Boolean(
      process.env.WHATSAPP_TOKEN &&
      process.env.WHATSAPP_PHONE_NUMBER_ID &&
      process.env.WHATSAPP_TEMPLATE_NAME,
    ),
    concierge: Boolean(process.env.CONCIERGE_API_KEY),
  };
}
export async function enqueue(db: Database, appointmentId: string, event: string) {
  const { data } = await getContent(db);
  for (const channel of ['email', 'whatsapp'] as const) {
    if (data.notifications[`${channel}Enabled`])
      await db.query(
        'INSERT INTO outbox(id,appointment_id,channel,event) VALUES($1,$2,$3,$4) ON CONFLICT(appointment_id,channel,event) DO NOTHING',
        [randomUUID(), appointmentId, channel, event],
      );
  }
}
let processing = false;
export async function processOutbox(db: Database) {
  if (processing) return;
  processing = true;
  try {
    const { data } = await getContent(db);
    const rows = (
      await db.query(
        "SELECT o.*,a.reference,a.email,a.phone,a.notification_consent,a.status AS appointment_status FROM outbox o JOIN appointments a ON a.id=o.appointment_id WHERE o.status='queued' AND o.attempts<3 ORDER BY o.created_at LIMIT 10",
      )
    ).rows;
    for (const row of rows) {
      try {
        if (row.channel === 'email') {
          if (!data.notifications.emailEnabled || !integrationStatus().email) continue;
          const mailer = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 587),
            secure: process.env.SMTP_PORT === '465',
            auth: process.env.SMTP_USER
              ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
              : undefined,
          });
          const to = [
            process.env.CLINIC_NOTIFICATION_EMAIL!,
            ...(row.notification_consent && row.email ? [row.email] : []),
          ];
          await mailer.sendMail({
            from: process.env.SMTP_FROM,
            to,
            subject: `${data.clinic.name} · ${row.reference}`,
            text: `Appointment reference: ${row.reference}\nCurrent status: ${row.appointment_status}\nPlease contact ${data.clinic.phone} for details. A pending request is not a confirmed appointment.`,
          });
        } else {
          if (!data.notifications.whatsappEnabled || !integrationStatus().whatsapp) continue;
          if (!row.notification_consent) {
            await db.query("UPDATE outbox SET status='skipped' WHERE id=$1", [row.id]);
            continue;
          }
          const response = await fetch(
            `https://graph.facebook.com/v22.0/${encodeURIComponent(process.env.WHATSAPP_PHONE_NUMBER_ID!)}/messages`,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                messaging_product: 'whatsapp',
                to: row.phone.replace(/\D/g, ''),
                type: 'template',
                template: {
                  name: process.env.WHATSAPP_TEMPLATE_NAME,
                  language: { code: process.env.WHATSAPP_LANGUAGE || 'en' },
                  components: [
                    {
                      type: 'body',
                      parameters: [
                        { type: 'text', text: row.reference },
                        { type: 'text', text: row.appointment_status },
                      ],
                    },
                  ],
                },
              }),
              signal: AbortSignal.timeout(10000),
            },
          );
          if (!response.ok) throw new Error('Provider rejected delivery');
        }
        await db.query("UPDATE outbox SET status='sent',attempts=attempts+1,error='' WHERE id=$1", [
          row.id,
        ]);
      } catch {
        await db.query(
          "UPDATE outbox SET attempts=attempts+1,status=CASE WHEN attempts>=2 THEN 'failed' ELSE 'queued' END,error='Delivery unsuccessful. Check provider configuration.' WHERE id=$1",
          [row.id],
        );
      }
    }
  } finally {
    processing = false;
  }
}
