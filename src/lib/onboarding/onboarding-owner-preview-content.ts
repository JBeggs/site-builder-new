import type { OnboardingState } from './types';
import type { LayoutThumbnailOwnerContent } from '@/components/onboarding/onboarding-layout-thumbnail';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

const PREVIEW_DEFAULTS: Record<
  'en' | 'af' | 'zu' | 'xh',
  { company: string; cta: string; product: string }
> = {
  en: { company: 'Your business', cta: 'Shop now', product: 'Item' },
  af: { company: 'Jou besigheid', cta: 'Koop nou', product: 'Item' },
  zu: { company: 'Ibhizinisi lakho', cta: 'Thenga manje', product: 'Into' },
  xh: { company: 'Ishishini lakho', cta: 'Thenga ngoku', product: 'Into' },
};

/** Owner-facing mini preview data derived from onboarding draft state. */
export function onboardingOwnerPreviewContent(
  state: OnboardingState
): LayoutThumbnailOwnerContent {
  const lang = asScriptedChatLang(state.chatLanguage);
  const defaults = PREVIEW_DEFAULTS[lang];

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
    .map((p) => ({
      name: p.name.trim(),
      price: p.price,
      imageDataUrl: p.imageDataUrl,
    }));

  return {
    companyName: state.companyName?.trim() || defaults.company,
    logoDataUrl: state.logoDataUrl,
    heroHeading: pageHero?.trim() || state.whatYouSell?.trim() || state.companyName?.trim(),
    heroIntro: pageIntro?.trim(),
    primaryCta: state.primaryCta?.trim() || defaults.cta,
    products: products.length ? products : undefined,
    placeholderProductLabel: defaults.product,
  };
}