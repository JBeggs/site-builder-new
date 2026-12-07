import type { FeatureConsentId } from '@/lib/commerce/feature-consent';
import {
  FEATURE_CONSENT_CATALOG,
  featuresOfferedInOnboarding,
  planMeetsFeature,
} from '@/lib/commerce/feature-consent';
import type { OnboardingState } from './types';
import { featureConsentExplanation } from '@/lib/i18n/feature-consent-copy';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import type { AiPlanId } from '@/config/ai-allowances';

export type OptionalExtraRow = {
  id: FeatureConsentId;
  title: string;
  description: string;
  planNote: string;
  allowed: boolean;
};

export function offeredOptionalExtras(state: OnboardingState): OptionalExtraRow[] {
  const lang = asScriptedChatLang(state.chatLanguage);
  const offered = new Set(featuresOfferedInOnboarding(state));
  const planId = (state.billingPlanId || 'free') as AiPlanId;

  return FEATURE_CONSENT_CATALOG.filter((f) => offered.has(f.id)).map((meta) => {
    const copy = featureConsentExplanation(lang, meta.id);
    const allowed = planMeetsFeature(meta.minPlan, planId);
    return {
      id: meta.id,
      title: copy.title,
      description: copy.body,
      planNote: copy.planNote,
      allowed,
    };
  });
}

export function applyOptionalExtrasSelection(
  state: OnboardingState,
  selected: FeatureConsentId[]
): OnboardingState {
  const offered = offeredOptionalExtras(state);
  const selectedSet = new Set(selected);
  const consent = { ...(state.featureConsent || {}) };
  for (const row of offered) {
    consent[row.id] = row.allowed && selectedSet.has(row.id);
  }
  return {
    ...state,
    featureConsent: consent,
    optionalExtrasCompleted: true,
  };
}

export const OPTIONAL_EXTRAS_SKIP_TOKEN = '__extras_skip__';
export const OPTIONAL_EXTRAS_CONTINUE_TOKEN = '__extras_continue__';