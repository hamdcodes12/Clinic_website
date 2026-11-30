import type { Content } from '../shared/content.js';
function escape(value: string) {
  return value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}
export function renderMetadata(template: string, pathname: string, data: Content) {
  let title = data.seo.title,
    description = data.seo.description,
    image = data.home.heroImage,
    status = 200;
  if (pathname.startsWith('/treatments/')) {
    const item = data.treatments.find((t) => t.id === pathname.split('/')[2] && t.published);
    if (item) {
      title = `${item.title} — ${data.clinic.name}`;
      description = item.description;
      image = item.image;
    } else status = 404;
  } else if (pathname.startsWith('/journal/')) {
    const item = data.articles.find((t) => t.id === pathname.split('/')[2] && t.published);
    if (item) {
      title = `${item.title} — ${data.clinic.name}`;
      description = item.excerpt;
      image = item.image;
    } else status = 404;
  } else if (pathname.startsWith('/specialists/')) {
    const item = data.specialists.find(
      (t) => t.id === pathname.split('/')[2] && t.published && t.verified,
    );
    if (item) {
      title = `${item.name} — ${data.clinic.name}`;
      description = item.bio.slice(0, 200);
      image = item.image;
    } else status = 404;
  } else if (pathname === '/book') title = `Request an Appointment — ${data.clinic.name}`;
  else if (pathname === '/privacy') title = `Privacy & Care — ${data.clinic.name}`;
  else if (!['/', '/admin'].includes(pathname) && !pathname.startsWith('/admin/')) status = 404;
  const origin = (data.seo.siteUrl || process.env.SITE_URL || '').replace(/\/$/, '');
  const noindex = pathname.startsWith('/admin') || pathname === '/book' || status === 404;
  const tags = [
    `<meta property="og:title" content="${escape(title)}"/>`,
    `<meta property="og:description" content="${escape(description)}"/>`,
    `<meta property="og:type" content="website"/>`,
    `<meta name="twitter:card" content="summary_large_image"/>`,
    ...(origin
      ? [
          `<link rel="canonical" href="${escape(origin + pathname)}"/>`,
          `<meta property="og:url" content="${escape(origin + pathname)}"/>`,
          ...(image
            ? [
                `<meta property="og:image" content="${escape(image.startsWith('/') ? origin + image : image)}"/>`,
              ]
            : []),
        ]
      : []),
    ...(noindex ? ['<meta name="robots" content="noindex,nofollow"/>'] : []),
  ];
  return {
    status,
    html: template
      .replace(/<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`)
      .replace(
        /<meta name="description" content="[^"]*"\s*\/?\s*>/,
        `<meta name="description" content="${escape(description)}"/>`,
      )
      .replace('</head>', tags.join('') + '</head>'),
  };
}
