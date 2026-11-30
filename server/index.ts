import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { renderMetadata } from './seo.js';
import { openDatabase, getContent } from './db.js';
import { createApp } from './app.js';
import { processOutbox } from './notifications.js';
const production = process.argv.includes('--production') || process.env.NODE_ENV === 'production';
if (production) {
  process.env.NODE_ENV = 'production';
  // Render provides the public URL after the service is created. An explicit
  // SITE_URL still takes precedence for a custom domain.
  process.env.SITE_URL ||= process.env.RENDER_EXTERNAL_URL;
  if (
    !process.env.SESSION_SECRET ||
    process.env.SESSION_SECRET.length < 32 ||
    !process.env.SITE_URL?.startsWith('https://')
  )
    throw new Error(
      'Production requires SESSION_SECRET (32+ characters), HTTPS SITE_URL, and DATABASE_URL.',
    );
}
const db = await openDatabase();
await db.query("DELETE FROM page_views WHERE created_at < NOW()-INTERVAL '90 days'");
const app = createApp(db, production);
app.use(
  '/images/uploads',
  express.static(path.resolve(process.env.UPLOAD_DIR || 'public/images/uploads'), {
    maxAge: '1d',
    dotfiles: 'deny',
  }),
);
app.get('/robots.txt', async (_req, res) => {
  const { data } = await getContent(db);
  res
    .type('text/plain')
    .send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n${data.seo.siteUrl ? `Sitemap: ${data.seo.siteUrl}/sitemap.xml` : ''}`,
    );
});
app.get('/sitemap.xml', async (_req, res) => {
  const { data } = await getContent(db);
  const origin = data.seo.siteUrl || process.env.SITE_URL;
  if (!origin) {
    res.status(503).send('Set the public site URL in Admin → SEO.');
    return;
  }
  const paths = [
    '/',
    '/book',
    '/privacy',
    ...data.treatments.filter((t) => t.published).map((t) => `/treatments/${t.id}`),
    ...data.articles.filter((a) => a.published).map((a) => `/journal/${a.id}`),
    ...data.specialists.filter((s) => s.published && s.verified).map((s) => `/specialists/${s.id}`),
  ];
  res
    .type('application/xml')
    .send(
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${origin.replace(/\/$/, '')}${p}</loc></url>`).join('')}</urlset>`,
    );
});
if (production) {
  const template = await readFile(path.resolve('dist/index.html'), 'utf8');
  app.use(express.static(path.resolve('dist'), { maxAge: '1h', index: false }));
  app.get('/{*path}', async (req, res) => {
    const { data } = await getContent(db);
    const result = renderMetadata(template, req.path, data);
    res.status(result.status).type('html').send(result.html);
  });
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
}
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || (production ? '0.0.0.0' : '127.0.0.1');
const server = app.listen(port, host, () =>
  console.log(
    `MS Physio Hub listening on ${host}:${port}\nPublic URL: ${process.env.SITE_URL || `http://localhost:${port}`}\nClinic admin: ${process.env.SITE_URL || `http://localhost:${port}`}/admin`,
  ),
);
const worker = setInterval(() => {
  processOutbox(db).catch(() => console.error('Notification queue unavailable'));
}, 30000);
const analyticsCleanup = setInterval(() => {
  db.query("DELETE FROM page_views WHERE created_at < NOW()-INTERVAL '90 days'").catch(() => console.error('Analytics cleanup unavailable'));
}, 24 * 3600000);
async function shutdown() {
  clearInterval(worker);
  clearInterval(analyticsCleanup);
  server.close();
  await db.close();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
