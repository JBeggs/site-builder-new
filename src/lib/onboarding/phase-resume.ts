import type { OnboardingPhase, OnboardingState } from './types';
import { isAddressComplete } from './onboarding-address';
import { isContactComplete } from './onboarding-contact';

/** Move phase forward for fields already collected so we never re-ask. */
export function resolvePhaseFromAnswers(state: OnboardingState): OnboardingState {
  const next = { ...state, products: [...state.products] };
  let phase: OnboardingPhase = next.phase;

  const jump = (p: OnboardingPhase) => {
    phase = p;
  };

  if (!next.chatLanguage) {
    jump('language');
    return { ...next, phase };
  }
  if (!next.email) {
    jump('account_email');
    return { ...next, phase };
  }
  if (!next.password) {
    jump('account_password');
    return { ...next, phase };
  }
  if (!next.companyName) {
    jump('company_name');
    return { ...next, phase };
  }
  if (!next.whatYouSell) {
    jump('what_you_sell');
    return { ...next, phase };
  }
  if (!isAddressComplete(next)) {
    jump('address');
    return { ...next, phase };
  }
  if (!isContactComplete(next)) {
    jump('contact');
    return { ...next, phase };
  }
  if (next.social === undefined && phase === 'social') {
    // social optional — only stay on social if we never left it empty-handed
  }
  if (!next.brandColor) {
    jump('brand_colors');
    return { ...next, phase };
  }
  if (!next.layout) {
    jump('layout');
    return { ...next, phase };
  }
  const pendingProduct = next.products.some((p) => !p.confirmed);
  if (pendingProduct || (next.products.length === 0 && phase === 'products')) {
    jump('products');
    return { ...next, phase };
  }
  if (phase !== 'complete' && phase !== 'review') {
    jump('review');
  }
  return { ...next, phase };
}