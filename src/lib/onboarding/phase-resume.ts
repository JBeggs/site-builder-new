import type { OnboardingPhase, OnboardingState } from './types';
import { isAddressComplete } from './onboarding-address';
import { isContactComplete } from './onboarding-contact';
import { isProductsPhaseComplete } from './onboarding-products';
import { isNewsSite } from './onboarding-news';
import { isBusinessContextComplete } from './onboarding-context';
import { isPageContentComplete } from './onboarding-page-content';
import { isFeatureConsentPhaseComplete } from '@/lib/commerce/feature-consent';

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
  if (!next.billingPlanId) {
    jump('choose_plan');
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
  if (!isBusinessContextComplete(next)) {
    jump('business_context');
    return { ...next, phase };
  }
  if (isNewsSite(next)) {
    if (!next.newsCoverageAreas && !next.newsCoverageSkipped) {
      jump('news_coverage');
      return { ...next, phase };
    }
    if (!next.newsSectionsRaw && !next.newsSectionsSkipped) {
      jump('news_sections');
      return { ...next, phase };
    }
    if (!next.newsEditorsRaw && !next.newsEditorsSkipped) {
      jump('news_editors');
      return { ...next, phase };
    }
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
  if (!next.brandColor || !next.brandColorsConfirmed) {
    jump('brand_colors');
    return { ...next, phase };
  }
  if (phase === 'brand_colors' && next.brandColorsConfirmed) {
    return { ...next, phase: 'brand_colors' };
  }
  if (next.brandingStep || phase === 'logo') {
    jump('logo');
    return { ...next, phase };
  }
  if (!next.layout || !next.layoutConfirmed) {
    jump('layout');
    return { ...next, phase };
  }
  if (phase === 'layout' && next.layoutConfirmed) {
    return { ...next, phase: 'layout' };
  }
  if (!isPageContentComplete(next)) {
    jump('page_content');
    return { ...next, phase };
  }
  if (!isNewsSite(next) && !isProductsPhaseComplete(next)) {
    jump('products');
    return { ...next, phase };
  }
  if (next.phase === 'open_chat') {
    return { ...next, phase: 'open_chat' };
  }
  if (!isFeatureConsentPhaseComplete(next)) {
    jump(next.phase === 'feature_consent' ? 'optional_extras' : 'optional_extras');
    return { ...next, phase };
  }
  if (!next.answerReview?.completed && phase !== 'answer_review' && phase !== 'open_chat') {
    jump('open_chat');
    return { ...next, phase };
  }
  if (phase !== 'complete' && phase !== 'review' && phase !== 'open_chat') {
    jump('review');
  }
  return { ...next, phase };
}