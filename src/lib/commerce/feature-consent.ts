import type { AiPlanId } from '@/config/ai-allowances';
import { planFeatures } from '@/config/plan-features';
import type { SiteConfig } from '@/lib/site-config';
import type { CommerceSettings, IntegrationsSettings } from '@/lib/site-config-commerce';
import {
  checkoutEnabledForPlan,
  paymentProvidersForPlan,
} from '@/config/plan-features';
import { mergeCommerceSettings, mergeIntegrationsSettings } from '@/lib/site-config-commerce';
import { isNewsSite } from '@/lib/onboarding/onboarding-news';
import type { OnboardingState } from '@/lib/onboarding/types';
import { canonicalizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';
import { featureConsentIntro } from '@/lib/i18n/feature-consent-copy';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

export const FEATURE_CONSENT_IDS = [
  'whatsapp_email_enquiries',
  'ai_assisted_edits',
  'online_card_checkout',
  'custom_domain',
  'newsletter_signup',
  'calcom_bookings',
  'courier_guy_shipping',
  'news_publisher_site',
  'storefront_contact_form',
  'storefront_about_page',
  'storefront_shipping_page',
  'storefront_returns_page',
  'storefront_faq_page',
  'storefront_privacy_page',
  'storefront_terms_page',
  'storefront_articles_promo',
  'storefront_community_band',
  'storefront_cookie_notice',
] as const;

export type FeatureConsentId = (typeof FEATURE_CONSENT_IDS)[number];

/** Shown in onboarding optional extras — keep this list short. */
export const ONBOARDING_PROMPTED_FEATURE_IDS: FeatureConsentId[] = [
  'whatsapp_email_enquiries',
  'online_card_checkout',
  'custom_domain',
  'calcom_bookings',
  'courier_guy_shipping',
  'newsletter_signup',
];

/** Free-tier catalog entries default on when absent from saved config (per site mode). */
export function freePlanDefaultOnFeatureIds(siteMode?: 'commerce' | 'news'): FeatureConsentId[] {
  return catalogFeaturesForSiteMode(siteMode)
    .filter((f) => f.minPlan === 'free')
    .map((f) => f.id);
}

/** @deprecated Prefer freePlanDefaultOnFeatureIds — kept for tests and imports. */
export const FREE_SITE_DEFAULT_ON_FEATURE_IDS: FeatureConsentId[] = [
  'whatsapp_email_enquiries',
  'ai_assisted_edits',
  'newsletter_signup',
  'storefront_contact_form',
  'storefront_about_page',
  'storefront_shipping_page',
  'storefront_returns_page',
  'storefront_faq_page',
  'storefront_privacy_page',
  'storefront_terms_page',
  'storefront_articles_promo',
  'storefront_community_band',
  'storefront_cookie_notice',
];

export const FEATURE_CONSENT_PLAN_SECTION_ORDER: AiPlanId[] = ['free', 'start', 'grow', 'news'];

export function featureCatalogByPlanSections(
  siteMode?: 'commerce' | 'news'
): Array<{ plan: AiPlanId; features: FeatureConsentMeta[] }> {
  const catalog = catalogFeaturesForSiteMode(siteMode);
  return FEATURE_CONSENT_PLAN_SECTION_ORDER.map((plan) => ({
    plan,
    features: catalog.filter((f) => f.minPlan === plan),
  })).filter((section) => section.features.length > 0);
}

export function featureConsentPlanSectionNeedsUpgrade(
  sectionPlan: AiPlanId,
  billingPlanId: AiPlanId
): boolean {
  return !planMeetsFeature(sectionPlan, billingPlanId);
}

export type FeatureConsentMap = Partial<Record<FeatureConsentId, boolean>>;

export type FeatureConsentMeta = {
  id: FeatureConsentId;
  label: string;
  minPlan: AiPlanId;
  commerceOnly?: boolean;
  newsOnly?: boolean;
};

export const FEATURE_CONSENT_CATALOG: FeatureConsentMeta[] = [
  {
    id: 'whatsapp_email_enquiries',
    label: 'WhatsApp & email enquiries',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'ai_assisted_edits',
    label: 'AI-assisted site edits in your dashboard',
    minPlan: 'free',
  },
  {
    id: 'online_card_checkout',
    label: 'Online card checkout (Yoco & PayFast)',
    minPlan: 'start',
    commerceOnly: true,
  },
  {
    id: 'custom_domain',
    label: 'Custom domain (your own .co.za, etc.)',
    minPlan: 'start',
  },
  {
    id: 'newsletter_signup',
    label: 'Newsletter sign-up in your storefront footer',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'calcom_bookings',
    label: 'Cal.com booking embed on your contact page',
    minPlan: 'grow',
  },
  {
    id: 'courier_guy_shipping',
    label: 'Courier Guy live shipping quotes at checkout',
    minPlan: 'grow',
    commerceOnly: true,
  },
  {
    id: 'news_publisher_site',
    label: 'Public news site (articles, categories, search)',
    minPlan: 'news',
    newsOnly: true,
  },
  {
    id: 'storefront_contact_form',
    label: 'Contact form on your storefront',
    minPlan: 'free',
  },
  {
    id: 'storefront_about_page',
    label: 'About / Our Story page',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_shipping_page',
    label: 'Shipping information page',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_returns_page',
    label: 'Returns & exchanges page',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_faq_page',
    label: 'FAQ page',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_privacy_page',
    label: 'Privacy policy page',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_terms_page',
    label: 'Terms of service page',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_articles_promo',
    label: 'Articles in navigation & home',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_community_band',
    label: '“Join our community” sign-up band on home',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_cookie_notice',
    label: 'Cookie notice banner',
    minPlan: 'free',
  },
];

const PLAN_RANK: Record<AiPlanId, number> = {
  free: 0,
  start: 1,
  grow: 2,
  business: 3,
  news: 3,
};

export function planMeetsFeature(minPlan: AiPlanId, billingPlanId: AiPlanId): boolean {
  return PLAN_RANK[billingPlanId] >= PLAN_RANK[minPlan];
}

function featureMetaAppliesToSite(
  meta: FeatureConsentMeta,
  site: { news: boolean }
): boolean {
  if (meta.commerceOnly && site.news) return false;
  if (meta.newsOnly && !site.news) return false;
  return true;
}

export function catalogFeaturesForSiteMode(siteMode?: 'commerce' | 'news'): FeatureConsentMeta[] {
  const news = siteMode === 'news';
  return FEATURE_CONSENT_CATALOG.filter((f) => featureMetaAppliesToSite(f, { news }));
}

export function featuresOfferedInOnboarding(state: OnboardingState): FeatureConsentId[] {
  const news = isNewsSite(state);
  return ONBOARDING_PROMPTED_FEATURE_IDS.filter((id) => {
    const meta = FEATURE_CONSENT_CATALOG.find((f) => f.id === id);
    return meta ? featureMetaAppliesToSite(meta, { news }) : false;
  });
}

export type FeatureConsentSiteContext = {
  billingPlanId: AiPlanId;
  siteMode?: 'commerce' | 'news';
};

/** Merge saved consent with free-tier defaults and explicit off for unanswered onboarding prompts. */
export function featureConsentWithSiteDefaults(
  input: FeatureConsentMap | null | undefined,
  ctx: FeatureConsentSiteContext
): FeatureConsentMap {
  const news = ctx.siteMode === 'news';
  const planId = ctx.billingPlanId || 'free';
  const out = mergeFeatureConsent(input);

  for (const id of freePlanDefaultOnFeatureIds(ctx.siteMode)) {
    if (out[id] !== undefined) continue;
    const meta = FEATURE_CONSENT_CATALOG.find((f) => f.id === id);
    if (!meta || !featureMetaAppliesToSite(meta, { news })) continue;
    if (planMeetsFeature(meta.minPlan, planId)) out[id] = true;
  }

  for (const id of ONBOARDING_PROMPTED_FEATURE_IDS) {
    if (out[id] !== undefined) continue;
    const meta = FEATURE_CONSENT_CATALOG.find((f) => f.id === id);
    if (!meta || !featureMetaAppliesToSite(meta, { news })) continue;
    if (meta.minPlan === 'free') continue;
    out[id] = false;
  }

  return out;
}

export function featureConsentPlanAvailable(
  meta: FeatureConsentMeta,
  billingPlanId: AiPlanId
): boolean {
  return planMeetsFeature(meta.minPlan, billingPlanId);
}

export function applyFeatureConsentBulk(
  current: FeatureConsentMap,
  billingPlanId: AiPlanId,
  siteMode: 'commerce' | 'news' | undefined,
  mode: 'select_available' | 'clear_available'
): FeatureConsentMap {
  const next = { ...current };
  const value = mode === 'select_available';
  for (const meta of catalogFeaturesForSiteMode(siteMode)) {
    if (!featureConsentPlanAvailable(meta, billingPlanId)) continue;
    next[meta.id] = value;
  }
  return next;
}

export function applyFeatureConsentBulkForPlan(
  current: FeatureConsentMap,
  billingPlanId: AiPlanId,
  siteMode: 'commerce' | 'news' | undefined,
  planSection: AiPlanId,
  mode: 'select_available' | 'clear_available'
): FeatureConsentMap {
  const next = { ...current };
  const value = mode === 'select_available';
  for (const meta of catalogFeaturesForSiteMode(siteMode)) {
    if (meta.minPlan !== planSection) continue;
    if (!featureConsentPlanAvailable(meta, billingPlanId)) continue;
    next[meta.id] = value;
  }
  return next;
}

export function nextFeatureConsentPrompt(state: OnboardingState): FeatureConsentId | null {
  const offered = featuresOfferedInOnboarding(state);
  const answered = state.featureConsent || {};
  for (const id of offered) {
    if (answered[id] === undefined) return id;
  }
  return null;
}

export function isFeatureConsentPhaseComplete(state: OnboardingState): boolean {
  if (state.optionalExtrasCompleted === true) return true;
  return nextFeatureConsentPrompt(state) === null;
}

export function beginFeatureConsentIntro(lang: ScriptedChatLang = 'en'): string {
  return featureConsentIntro(lang);
}

export function parseFeatureConsentReply(
  text: string,
  chatLanguage?: string
): boolean | null {
  const canonical = canonicalizeOnboardingOption(text.trim(), chatLanguage);
  const t = canonical.toLowerCase();
  if (t === 'yes' || t === '__feature_yes__') return true;
  if (t === 'no' || t === 'skip' || t === '__feature_no__' || t === '__feature_skip__') return false;
  return null;
}

export function mergeFeatureConsent(input?: FeatureConsentMap | null): FeatureConsentMap {
  const out: FeatureConsentMap = {};
  for (const id of FEATURE_CONSENT_IDS) {
    if (typeof input?.[id] === 'boolean') out[id] = input[id];
  }
  return out;
}

export function featureConsentAccepted(
  config: Pick<SiteConfig, 'billingPlanId' | 'featureConsent' | 'siteMode'>,
  id: FeatureConsentId
): boolean {
  const consent = featureConsentWithSiteDefaults(config.featureConsent, {
    billingPlanId: (config.billingPlanId || 'free') as AiPlanId,
    siteMode: config.siteMode,
  });
  if (consent[id] !== true) return false;
  const meta = FEATURE_CONSENT_CATALOG.find((f) => f.id === id);
  if (!meta) return false;
  const planId = (config.billingPlanId || 'free') as AiPlanId;
  return planMeetsFeature(meta.minPlan, planId);
}

export function commerceFromFeatureConsent(
  billingPlanId: AiPlanId,
  consent: FeatureConsentMap,
  existing?: Partial<CommerceSettings> | null
): CommerceSettings {
  const base = mergeCommerceSettings(existing);
  const checkoutOk =
    consent.online_card_checkout === true && checkoutEnabledForPlan(billingPlanId);
  const enquiriesOk = consent.whatsapp_email_enquiries === true;
  const providers = checkoutOk ? paymentProvidersForPlan(billingPlanId) : (['cash'] as const);
  const courierOk =
    consent.courier_guy_shipping === true && planFeatures(billingPlanId).courierGuyShipping;
  return mergeCommerceSettings({
    ...base,
    onlineCheckoutEnabled: checkoutOk,
    whatsappEmailEnquiriesEnabled: enquiriesOk,
    paymentProviders: [...providers],
    courierGuyRates: courierOk,
  });
}

export function integrationsFromFeatureConsent(
  billingPlanId: AiPlanId,
  consent: FeatureConsentMap,
  existing?: Partial<IntegrationsSettings> | null
): IntegrationsSettings {
  const base = mergeIntegrationsSettings(existing);
  const newsletterOk =
    consent.newsletter_signup === true && planFeatures(billingPlanId).newsletter;
  const bookingsOk = consent.calcom_bookings === true && planFeatures(billingPlanId).bookings;
  return mergeIntegrationsSettings({
    ...base,
    newsletterProvider: newsletterOk
      ? base.newsletterProvider === 'none'
        ? 'backend'
        : base.newsletterProvider
      : 'none',
    calcomUrl: bookingsOk ? base.calcomUrl : undefined,
  });
}

export function applyFeatureConsentToConfigFields(
  billingPlanId: AiPlanId,
  consent: FeatureConsentMap,
  existing?: {
    commerce?: Partial<CommerceSettings> | null;
    integrations?: Partial<IntegrationsSettings> | null;
  }
): {
  featureConsent: FeatureConsentMap;
  commerce: CommerceSettings;
  integrations: IntegrationsSettings;
} {
  const merged = mergeFeatureConsent(consent);
  return {
    featureConsent: merged,
    commerce: commerceFromFeatureConsent(billingPlanId, merged, existing?.commerce),
    integrations: integrationsFromFeatureConsent(billingPlanId, merged, existing?.integrations),
  };
}

export function acceptedFeaturesList(
  config: Pick<SiteConfig, 'billingPlanId' | 'featureConsent'>
): { id: FeatureConsentId; label: string; active: boolean }[] {
  return FEATURE_CONSENT_CATALOG.map((f) => ({
    id: f.id,
    label: f.label,
    active: featureConsentAccepted(config, f.id),
  })).filter((row) => config.featureConsent?.[row.id] === true);
}