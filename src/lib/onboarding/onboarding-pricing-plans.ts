import type { AiPlanId } from '@/config/ai-allowances';
import { AI_PLANS } from '@/config/ai-allowances';
import { PLAN_FEATURES } from '@/config/plan-features';
import { asScriptedChatLang, type ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import {
  pricingPlanCardLines,
  pricingPlansLead,
  pricingPlanTitle,
} from '@/lib/i18n/onboarding-pricing-plans-copy';

export const PRICING_PLAN_ORDER: AiPlanId[] = ['free', 'start', 'grow', 'business', 'news'];

export type OnboardingPricingPlanCard = {
  id: AiPlanId;
  title: string;
  lines: string[];
};

/** Customer-facing plan cards after language pick (values from plan-features + ai-allowances). */
export function buildOnboardingPricingPlanCards(
  language?: string
): { lead: string; plans: OnboardingPricingPlanCard[] } {
  const lang = asScriptedChatLang(language);
  const plans = PRICING_PLAN_ORDER.map((id) => {
    const features = PLAN_FEATURES[id];
    const allowance = AI_PLANS[id];
    return {
      id,
      title: pricingPlanTitle(lang, id, features.priceZarMonthly, allowance.label),
      lines: pricingPlanCardLines(lang, id, features, allowance.monthlyEdits),
    };
  });
  return { lead: pricingPlansLead(lang), plans };
}