import type { SiteConfigParsed } from './site-config-schema';

export type StoreLayoutId = 'modern' | 'classic' | 'minimal' | 'bold';

export type SiteConfig = SiteConfigParsed;

export interface SiteConfigContact {
  email?: string;
  phone?: string;
  addressLine?: string;
}

export type SiteConfigCompanySource = {
  id: string;
  slug: string;
  name: string;
  email: string;
  phone?: string;
  description?: string;
  brand_color?: string;
  logo_url?: string;
  address_street?: string;
  address_city?: string;
  address_country?: string;
};

export function buildSiteConfig(input: {
  company: SiteConfigCompanySource;
  billingPlanId?: SiteConfig['billingPlanId'];
  siteMode?: SiteConfig['siteMode'];
  news?: SiteConfig['news'];
  layout: StoreLayoutId;
  brandColor: string;
  secondaryColor?: string;
  tagline?: string;
  about?: string;
  social?: SiteConfig['social'];
  productRefs: { id: string; slug: string }[];
  categoryId?: string;
  deployId?: string;
  preferredLanguage?: string;
  preferredLanguageLabel?: string;
  commerce?: SiteConfig['commerce'];
  seo?: SiteConfig['seo'];
  analytics?: SiteConfig['analytics'];
  integrations?: SiteConfig['integrations'];
}): SiteConfig {
  const addressParts = [
    input.company.address_street,
    input.company.address_city,
    input.company.address_country,
  ].filter(Boolean);

  return {
    version: Date.now(),
    configured: true,
    companyId: input.company.id,
    companySlug: input.company.slug,
    billingPlanId: input.billingPlanId ?? 'free',
    siteMode: input.siteMode ?? 'commerce',
    news: input.news,
    layout: input.layout,
    brandColor: input.brandColor,
    secondaryColor: input.secondaryColor,
    logoUrl: input.company.logo_url || '',
    name: input.company.name,
    tagline: input.tagline,
    description: input.company.description || input.company.name,
    about: input.about,
    contact: {
      email: input.company.email,
      phone: input.company.phone,
      addressLine: addressParts.join(', '),
    },
    social: input.social,
    productRefs: input.productRefs,
    categoryId: input.categoryId,
    publishedAt: new Date().toISOString(),
    deployId: input.deployId,
    preferredLanguage: input.preferredLanguage,
    preferredLanguageLabel: input.preferredLanguageLabel,
    commerce: input.commerce,
    seo: input.seo,
    analytics: input.analytics,
    integrations: input.integrations,
  };
}

/** Client-side fallback for storefront components (bundled at build). */
export function readSiteConfigClientFallback(): SiteConfig | null {
  if (typeof window === 'undefined') return null;
  const el = document.getElementById('site-config-json');
  if (!el?.textContent) return null;
  try {
    const parsed = JSON.parse(el.textContent) as SiteConfig;
    return parsed.configured ? parsed : null;
  } catch {
    return null;
  }
}

export function layoutStorageKey(companyId: string): string {
  return `sitebuilder_layout_${companyId}`;
}