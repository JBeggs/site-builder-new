import type { AiPlanId } from './ai-allowances';
import { AI_PLANS } from './ai-allowances';
import {
  type BillingInterval,
  planPriceZarForInterval,
} from './billing-checkout';

/** User-facing plan name (News shows Beta). */
export function planPublicLabel(planId: AiPlanId): string {
  const base = AI_PLANS[planId]?.label ?? planId;
  if (planId === 'news') return `${base} (Beta)`;
  return base;
}

export function formatPlanPriceLine(
  planId: AiPlanId,
  interval: BillingInterval,
  lang: 'en' | 'af' | 'zu' | 'xh' = 'en'
): string {
  const label = planPublicLabel(planId);
  const zar = planPriceZarForInterval(planId, interval);
  if (planId === 'free') {
    const phrase = {
      en: 'Free plan — R0',
      af: 'Gratis-plan — R0',
      zu: 'Uhlelo lwamahhala — R0',
      xh: 'Iplani yasimahla — R0',
    };
    return phrase[lang];
  }
  const formatted = `R${zar.toLocaleString('en-US')}`;
  if (interval === 'annual') {
    const perYear = { en: '/yr', af: '/jr', zu: '/unyaka', xh: '/unyaka' };
    return `${label}, ${formatted}${perYear[lang]}`;
  }
  const perMo = { en: '/mo', af: '/maand', zu: '/inyanga', xh: '/inyanga' };
  return `${label}, ${formatted}${perMo[lang]}`;
}