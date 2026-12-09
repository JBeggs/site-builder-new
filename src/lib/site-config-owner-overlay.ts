import { z } from 'zod';
import type { SiteConfig } from '@/lib/site-config';
import {
  analyticsSettingsSchema,
  commerceSettingsSchema,
  integrationsSettingsSchema,
  mergeAnalyticsSettings,
  mergeCommerceSettings,
  mergeIntegrationsSettings,
  mergeSeoSettings,
  seoSettingsSchema,
} from '@/lib/site-config-commerce';
import { mergeFeatureConsent, type FeatureConsentMap } from '@/lib/commerce/feature-consent';

/** Backend `SiteSetting.key` for owner-editable runtime overlay (model `SiteSetting`, type `json`). */
export const SITE_BUILDER_OWNER_OVERLAY_SETTING_KEY = 'site_builder_owner_overlay';

export const siteConfigOwnerOverlaySchema = z.object({
  version: z.number().optional(),
  commerce: commerceSettingsSchema.partial().optional(),
  seo: seoSettingsSchema.partial().optional(),
  analytics: analyticsSettingsSchema.partial().optional(),
  integrations: integrationsSettingsSchema.partial().optional(),
  featureConsent: z.record(z.string(), z.boolean()).optional(),
});

export type SiteConfigOwnerOverlay = z.infer<typeof siteConfigOwnerOverlaySchema>;

export function parseSiteConfigOwnerOverlay(input: unknown): SiteConfigOwnerOverlay | null {
  const parsed = siteConfigOwnerOverlaySchema.safeParse(input);
  return parsed.success ? parsed.data : null;
}

export function mergeOwnerOverlayIntoSiteConfig(
  base: SiteConfig,
  overlay: SiteConfigOwnerOverlay | null | undefined
): SiteConfig {
  if (!overlay) return base;
  const featureConsent: FeatureConsentMap | undefined = overlay.featureConsent
    ? mergeFeatureConsent({ ...base.featureConsent, ...overlay.featureConsent })
    : base.featureConsent;
  return {
    ...base,
    commerce: mergeCommerceSettings({ ...base.commerce, ...overlay.commerce }),
    seo: mergeSeoSettings({ ...base.seo, ...overlay.seo }),
    analytics: mergeAnalyticsSettings({ ...base.analytics, ...overlay.analytics }),
    integrations: mergeIntegrationsSettings({ ...base.integrations, ...overlay.integrations }),
    featureConsent,
    version: overlay.version ?? base.version,
  };
}