import { emptyOnboardingState, type OnboardingState } from './types';

/** Minimal onboarding state that phase-resume keeps on the products step. */
export function stateAtProductsPhase(chatLanguage: string = 'en'): OnboardingState {
  return {
    ...emptyOnboardingState(),
    chatLanguage,
    phase: 'products',
    email: 'o@test.com',
    password: 'x',
    companyName: 'Shop',
    whatYouSell: 'Handmade goods',
    description: 'Handmade goods',
    contextSkipped: {
      target_customers: true,
      tone: true,
      usp: true,
      service_area: true,
      hours: true,
      social: true,
      cta: true,
    },
    addressLine: 'Online only',
    contactEmail: 'o@test.com',
    contactPhoneSkipped: true,
    brandColor: '#4F46E5',
    layout: 'modern',
    pageContentSkipped: { about: true, contact: true, shop: true },
    productCollectStep: 'intro',
    products: [],
  };
}