import type { OnboardingState } from './types';
import type { LayoutThumbnailOwnerContent } from '@/components/onboarding/onboarding-layout-thumbnail';

/** Owner-facing mini preview data derived from onboarding draft state. */
export function onboardingOwnerPreviewContent(
  state: OnboardingState
): LayoutThumbnailOwnerContent {
  const pageHero =
    state.pageContent?.shop?.heading ||
    state.pageContent?.about?.heading ||
    state.pageContent?.contact?.heading;
  const pageIntro =
    state.pageContent?.shop?.intro ||
    state.pageContent?.about?.intro ||
    state.description ||
    state.whatYouSell;

  const products = (state.products ?? [])
    .filter((p) => p.name?.trim())
    .slice(0, 4)
    .map((p) => ({ name: p.name.trim(), price: p.price }));

  return {
    companyName: state.companyName?.trim() || 'Your business',
    logoDataUrl: state.logoDataUrl,
    heroHeading: pageHero?.trim() || state.whatYouSell?.trim() || state.companyName?.trim(),
    heroIntro: pageIntro?.trim(),
    primaryCta: state.primaryCta?.trim() || 'Shop now',
    products: products.length ? products : undefined,
  };
}