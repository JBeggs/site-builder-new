import {
  AI_PLANS,
  type AiPlanId,
} from '@/config/ai-allowances';
import {
  catalogEntry,
  type OnboardingPricingFeatureId,
} from '@/config/onboarding-pricing-catalog';
import { newsPlanGentleMention } from '@/lib/i18n/onboarding-pricing-copy';
import type { OnboardingState } from './types';

export type PaidExtraSelection = {
  featureId: OnboardingPricingFeatureId;
  label: string;
  priceZarMonthly?: number;
  planId?: AiPlanId;
};

export function pricingWelcomeBlurb(): string {
  return (
    `You can build and launch on the Free plan (${AI_PLANS.free.monthlyEdits} AI-assisted edits/month). ` +
    `Paid plans (Start R${AI_PLANS.start.priceZar}, Grow R${AI_PLANS.grow.priceZar}, Business R${AI_PLANS.business.priceZar}/month) unlock more AI capacity — no pressure, decide anytime.`
  );
}

export function appendPricingIntroOnce(message: string, state: OnboardingState): { text: string; state: OnboardingState } {
  if (state.pricingIntroShown) return { text: message, state };
  return {
    text: `${message}\n\n${pricingWelcomeBlurb()}`,
    state: { ...state, pricingIntroShown: true },
  };
}

export function recordPaidExtra(
  state: OnboardingState,
  featureId: OnboardingPricingFeatureId
): { state: OnboardingState; mention: string | null } {
  const entry = catalogEntry(featureId);
  const existing = state.paidExtrasSelections || [];
  if (existing.some((e) => e.featureId === featureId)) {
    return { state, mention: null };
  }
  const selection: PaidExtraSelection = {
    featureId,
    label: entry.label,
    priceZarMonthly: entry.priceZarMonthly,
    planId: entry.planId,
  };
  const mention =
    featureId === 'plan_news'
      ? newsPlanGentleMention(state.chatLanguage)
      : entry.gentleMention;
  return {
    state: { ...state, paidExtrasSelections: [...existing, selection] },
    mention,
  };
}

export function reviewFeatureToPricingId(text: string): OnboardingPricingFeatureId | null {
  const t = text.toLowerCase();
  if (t.includes('cart') || t.includes('checkout') || t.includes('payment')) return 'online_payments';
  if (t.includes('custom domain') || t.includes('own domain')) return 'custom_domain';
  if (t.includes('newsletter') || t.includes('cal.com') || t.includes('booking')) return 'newsletter_booking';
  if (t.includes('all of the above')) return 'online_payments';
  return null;
}

export function paymentsProviderPrompt(): string {
  return (
    '**Yoco** suits in-person + online card payments with a simple SA dashboard. **PayFast** is a well-known SA gateway many shoppers already trust. ' +
    'Start (R99/month) includes **both** — pick Yoco, PayFast, or both to tell our team what to prioritise. Registration already opens Yoco/PayFast setup tasks for us; you keep your own merchant account and never paste API keys in this chat.'
  );
}

export function formatPaidExtrasSummary(state: OnboardingState): string | null {
  const extras = state.paidExtrasSelections || [];
  if (!extras.length) return null;
  const lines = extras.map((e) => {
    if (e.priceZarMonthly !== undefined && e.planId) {
      const plan = e.planId && e.planId in AI_PLANS ? AI_PLANS[e.planId as AiPlanId] : null;
      return `• ${e.label}: ${plan?.label ?? e.planId} — R${e.priceZarMonthly}/month (optional — continuing on Free is fine)`;
    }
    return `• ${e.label}: noted for after launch (no price in site-builder config)`;
  });
  const monthly = extras
    .filter((e) => e.priceZarMonthly !== undefined)
    .reduce((sum, e) => sum + (e.priceZarMonthly || 0), 0);
  const footer =
    monthly > 0
      ? `\nIf you chose every paid plan above, that would be about R${monthly}/month — you can upgrade one feature at a time or stay on Free.`
      : '\nYou can enable these later; nothing is charged during onboarding.';
  return `**Optional paid extras you showed interest in:**\n${lines.join('\n')}${footer}`;
}

export function imageGenerationPricingNote(): string {
  return catalogEntry('ai_image_generation').gentleMention;
}