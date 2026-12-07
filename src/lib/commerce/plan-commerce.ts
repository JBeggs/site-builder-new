import type { AiPlanId } from '@/config/ai-allowances';
import { DEFAULT_AI_PLAN_ID } from '@/config/ai-allowances';
import {
  checkoutEnabledForPlan,
  paymentProvidersForPlan,
} from '@/config/plan-features';
import type { CommerceSettings } from '@/lib/site-config-commerce';
import { mergeCommerceSettings } from '@/lib/site-config-commerce';
import type { IntegrationsSettings } from '@/lib/site-config-commerce';
import { mergeIntegrationsSettings } from '@/lib/site-config-commerce';

export function commerceSettingsForBillingPlan(
  planId: AiPlanId = DEFAULT_AI_PLAN_ID,
  existing?: Partial<CommerceSettings> | null
): CommerceSettings {
  const base = mergeCommerceSettings(existing);
  const providers = paymentProvidersForPlan(planId);
  return mergeCommerceSettings({
    ...base,
    paymentProviders: providers,
    onlineCheckoutEnabled: checkoutEnabledForPlan(planId),
    courierGuyRates: planId === 'grow' || planId === 'business' || planId === 'news',
  });
}

export function integrationsForBillingPlan(
  planId: AiPlanId,
  existing?: Partial<IntegrationsSettings> | null
): IntegrationsSettings {
  const base = mergeIntegrationsSettings(existing);
  if (planId === 'free' || planId === 'start') {
    return mergeIntegrationsSettings({
      ...base,
      newsletterProvider: base.newsletterProvider === 'backend' ? 'none' : base.newsletterProvider,
    });
  }
  return base;
}