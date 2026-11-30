import { z } from 'zod';
const safeUrl = z
  .string()
  .max(2000)
  .refine(
    (v) => !v || /^https:\/\//.test(v) || /^\/images\/[a-zA-Z0-9_./-]+$/.test(v),
    'Use an HTTPS URL or a local /images/ path.',
  );
const text = (max = 2000) => z.string().max(max);
export const contentSchema = z.object({
  clinic: z.object({
    name: text(100).min(1),
    tagline: text(200),
    phone: z.string().regex(/^\+?[\d\s()-]{7,22}$/),
    instagram: z.string().regex(/^[a-zA-Z0-9_.]{1,50}$/),
    address: text(500),
    email: z.union([z.email(), z.literal('')]),
    hours: text(1000),
    mapsUrl: z.url().startsWith('https://www.google.com/maps/'),
  }),
  home: z.object({
    eyebrow: text(100),
    headline: text(100),
    headlineAccent: text(100),
    description: text(500),
    heroImage: safeUrl,
    heroIllustrative: z.boolean(),
    philosophyTitle: text(200),
    philosophyText: text(3000),
    philosophyImage: safeUrl,
    journeyTitle: text(200),
  }),
  treatments: z
    .array(
      z.object({
        id: z
          .string()
          .regex(/^[a-z0-9-]+$/)
          .max(100),
        title: text(100).min(1),
        subtitle: text(200),
        description: text(500),
        image: safeUrl,
        focus: z.array(text(200)).max(12),
        details: text(10000),
        published: z.boolean(),
      }),
    )
    .max(30),
  specialists: z
    .array(
      z.object({
        id: z
          .string()
          .regex(/^[a-z0-9-]+$/)
          .max(100),
        name: text(100).min(1),
        role: text(100),
        qualifications: text(500),
        bio: text(5000),
        image: safeUrl,
        treatments: z.array(text(100)).max(30),
        verified: z.boolean(),
        published: z.boolean(),
      }),
    )
    .max(50),
  gallery: z
    .array(
      z.object({
        id: text(100),
        title: text(200),
        image: safeUrl,
        caption: text(500),
        illustrative: z.boolean(),
      }),
    )
    .max(50),
  articles: z
    .array(
      z.object({
        id: z
          .string()
          .regex(/^[a-z0-9-]+$/)
          .max(100),
        title: text(200),
        category: text(100),
        excerpt: text(500),
        body: text(20000),
        image: safeUrl,
        source: safeUrl,
        published: z.boolean(),
      }),
    )
    .max(100),
  reviews: z
    .array(
      z.object({
        id: text(100),
        name: text(100),
        quote: text(2000),
        source: safeUrl,
        rating: z.number().int().min(1).max(5).optional(),
        verified: z.boolean(),
        consent: z.boolean(),
        published: z.boolean(),
      }),
    )
    .max(100),
  faqs: z.array(z.object({ question: text(300), answer: text(2000) })).max(40),
  seo: z.object({
    title: text(200),
    description: text(500),
    siteUrl: z.union([z.url().startsWith('https://'), z.literal('')]),
  }),
  notifications: z.object({
    emailEnabled: z.boolean(),
    whatsappEnabled: z.boolean(),
    conciergeEnabled: z.boolean(),
  }),
});
export const appointmentSchema = z.object({
  treatment: z.string().min(1).max(100),
  specialist: z.string().max(100).default(''),
  slotId: z.string().uuid().optional(),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  preferredTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  name: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{10,20}$/),
  email: z.union([z.email().max(254), z.literal('')]).default(''),
  consent: z.literal(true),
  notificationConsent: z.boolean().default(false),
  idempotencyKey: z.string().uuid(),
  website: z.string().max(0).optional(),
});
export const inquirySchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{10,20}$/),
  message: z.string().trim().min(5).max(1000),
  consent: z.literal(true),
  website: z.string().max(0).optional(),
});
export { istNow, isFuture } from './time.js';
