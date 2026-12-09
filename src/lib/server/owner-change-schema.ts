import { z } from 'zod';
import { storeLayoutSchema } from '@/lib/site-config-schema';

export const ownerChangeSetSchema = z.object({
  summary: z.string().max(500),
  siteConfig: z
    .object({
      tagline: z.string().max(300).optional(),
      about: z.string().max(10000).optional(),
      brandColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      layout: storeLayoutSchema.optional(),
      heroTitle: z.string().max(200).optional(),
      heroSubtitle: z.string().max(500).optional(),
      /** New logo image (data URL or https) — regenerates favicons on apply. */
      logoDataUrl: z.string().max(12_000_000).optional(),
    })
    .optional(),
  company: z
    .object({
      name: z.string().max(200).optional(),
      description: z.string().max(5000).optional(),
      phone: z.string().max(40).optional(),
      email: z.string().email().optional(),
    })
    .optional(),
  products: z
    .array(
      z.object({
        action: z.enum(['create', 'update']),
        id: z.string().uuid().optional(),
        name: z.string().min(1),
        description: z.string().min(1),
        price: z.string().min(1),
        imageUrl: z.string().url().optional(),
      })
    )
    .optional(),
  articles: z
    .array(
      z.object({
        action: z.enum(['create']),
        title: z.string().min(1),
        excerpt: z.string().max(500).optional(),
        content: z.string().min(1),
        status: z.enum(['draft', 'published']).default('published'),
      })
    )
    .optional(),
});

export type OwnerChangeSet = z.infer<typeof ownerChangeSetSchema>;