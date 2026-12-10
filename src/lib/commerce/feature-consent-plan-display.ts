import { AI_PLANS, type AiPlanId } from '@/config/ai-allowances';
import { planPublicLabel } from '@/config/plan-display';
import { PLAN_FEATURES, planFeatures } from '@/config/plan-features';
import { OWNER_FEATURE_CONSENT_LINKS } from './feature-consent-catalog';

export type FeatureConsentPlanSectionHeading = {
  planId: AiPlanId;
  label: string;
  priceZarMonthly: number | null;
  priceFormatted: string;
  keyLimitSummary: string;
  /** False when plan id is unknown or price is not defined in PLAN_FEATURES / AI_PLANS. */
  priceConfigured: boolean;
};

/** Upgrade / billing entry point on the owner dashboard (AI plans widget). */
export const FEATURE_CONSENT_UPGRADE_HREF = OWNER_FEATURE_CONSENT_LINKS.upgrade;

function formatPlanPrice(zar: number): string {
  return zar === 0 ? 'R0/month' : `R${zar.toLocaleString('en-US')}/month`;
}

/**
 * Plan price from PLAN_FEATURES.priceZarMonthly (sourced from AI_PLANS in plan-features.ts).
 * Key limits from PLAN_FEATURES.maxProducts and AI_PLANS.monthlyEdits.
 */
export function featureConsentPlanSectionHeading(
  planId: AiPlanId,
  siteMode?: 'commerce' | 'news'
): FeatureConsentPlanSectionHeading {
  const aiPlan = AI_PLANS[planId];
  const caps = PLAN_FEATURES[planId];
  if (!aiPlan || !caps) {
    return {
      planId,
      label: planId,
      priceZarMonthly: null,
      priceFormatted: '',
      keyLimitSummary: '',
      priceConfigured: false,
    };
  }

  const priceZarMonthly = caps.priceZarMonthly;
  const priceConfigured =
    typeof priceZarMonthly === 'number' && priceZarMonthly === aiPlan.priceZar;

  const keyLimitSummary =
    planId === 'news' || siteMode === 'news'
      ? `News publisher · ${aiPlan.monthlyEdits.toLocaleString('en-US')} AI edits/month`
      : `Up to ${caps.maxProducts} products · ${aiPlan.monthlyEdits} AI edits/month`;

  return {
    planId,
    label: planPublicLabel(planId),
    priceZarMonthly,
    priceFormatted: formatPlanPrice(priceZarMonthly),
    keyLimitSummary,
    priceConfigured,
  };
}

/** Intro copy for the owner Feature choices panel (two sentences). */
export const FEATURE_CONSENT_NEWS_SECTION_COMMERCE_COPY =
  'The News plan turns your site into a full local news publisher with articles, categories, and search — not an add-on to a shop.';

export function featureConsentNewsUpgradeLinkLabel(): string {
  return `Upgrade to ${planPublicLabel('news')}`;
}

export const FEATURE_CONSENT_COMMERCE_ONLY_LOCKED_COPY =
  'This option is for online shop sites. It does not apply while your site runs as a news publisher.';

export const FEATURE_CONSENT_NEWS_ONLY_LOCKED_COPY =
  'Available on the News publisher plan when your site is set up as a news site.';

export function featureConsentOwnerPanelIntro(planLabel: string): string {
  return (
    `Plans set your product limits, AI edits, and which paid extras you can switch on. ` +
    `Choose what appears on your storefront — free features stay on by default on your ${planLabel} plan unless you turn them off.`
  );
}