import { z } from 'zod';
import {
  analyticsSettingsSchema,
  commerceSettingsSchema,
  integrationsSettingsSchema,
  seoSettingsSchema,
} from './site-config-commerce';

export const billingPlanIdSchema = z.enum(['free', 'start', 'grow', 'business', 'news']);

export const storeLayoutSchema = z.enum(['modern', 'classic', 'minimal', 'bold']);

export const siteModeSchema = z.enum(['commerce', 'news']).default('commerce');

export const newsSettingsSchema = z.object({
  coverageAreas: z.string().max(500),
  sections: z.array(
    z.object({
      slug: z.string().min(1),
      name: z.string().min(1),
      color: z.string().optional(),
    })
  ),
  editors: z.array(
    z.object({
      slug: z.string().min(1),
      name: z.string().min(1),
    })
  ),
  breakingHeadline: z.string().max(300).optional(),
});

export const siteConfigSchema = z.object({
  version: z.number().int().positive(),
  configured: z.boolean(),
  companyId: z.string().min(1),
  companySlug: z.string().min(1),
  /** Active billing tier — gates checkout, domains, etc. (defaults to Free at launch). */
  billingPlanId: billingPlanIdSchema.default('free'),
  siteMode: siteModeSchema.optional(),
  layout: storeLayoutSchema,
  brandColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  logoUrl: z.string(),
  name: z.string().min(1).max(200),
  tagline: z.string().max(300).optional(),
  description: z.string().max(5000),
  about: z.string().max(10000).optional(),
  contact: z.object({
    email: z.string().email().optional(),
    phone: z.string().max(40).optional(),
    addressLine: z.string().max(500).optional(),
  }),
  social: z
    .object({
      facebook: z.string().url().optional(),
      instagram: z.string().url().optional(),
      twitter: z.string().url().optional(),
      linkedin: z.string().url().optional(),
      tiktok: z.string().url().optional(),
      website: z.string().url().optional(),
    })
    .optional(),
  productRefs: z.array(
    z.object({
      id: z.string().uuid(),
      slug: z.string().min(1),
    })
  ),
  categoryId: z.string().uuid().optional(),
  publishedAt: z.string().datetime().optional(),
  deployId: z.string().optional(),
  preferredLanguage: z.string().max(20).optional(),
  preferredLanguageLabel: z.string().max(80).optional(),
  commerce: commerceSettingsSchema.optional(),
  seo: seoSettingsSchema.optional(),
  analytics: analyticsSettingsSchema.optional(),
  integrations: integrationsSettingsSchema.optional(),
  news: newsSettingsSchema.optional(),
});

export type SiteConfigParsed = z.infer<typeof siteConfigSchema>;

export function parseSiteConfig(input: unknown): SiteConfigParsed {
  return siteConfigSchema.parse(input);
}

export function safeParseSiteConfig(input: unknown) {
  return siteConfigSchema.safeParse(input);
}