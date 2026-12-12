import type { UiKey } from '@/lib/i18n/onboarding-ui';

export type AnswerReviewFieldMeta = {
  uiKey?: UiKey;
};

const PAGE_CONTENT_KEYS: Record<string, UiKey> = {
  about: 'reviewPageAbout',
  contact: 'reviewPageContact',
  shop: 'reviewPageShop',
};

export function answerReviewUiKeyForField(field: string): UiKey | null {
  const base: Record<string, UiKey> = {
    companyName: 'companyName',
    email: 'ownerEmail',
    contactEmail: 'contactEmail',
    contactPhone: 'reviewPhone',
    whatYouSell: 'whatYouSell',
    description: 'whatYouSell',
    addressLine: 'address',
    serviceArea: 'reviewServiceArea',
    primaryCta: 'reviewPrimaryCta',
    targetCustomers: 'reviewIdealCustomers',
    toneOfVoice: 'reviewTone',
    uniqueSellingPoints: 'reviewUnique',
    openingHours: 'reviewHours',
    featureConsent: 'reviewSectionFeatures',
  };
  if (base[field]) return base[field];
  if (field.startsWith('social.')) return null;
  if (field.startsWith('pageContent.')) {
    const page = field.split('.')[1];
    return PAGE_CONTENT_KEYS[page] ?? null;
  }
  return null;
}

export function isKnownAnswerReviewField(field: string): boolean {
  if (field.startsWith('featureConsent.')) return true;
  if (field.startsWith('social.')) return true;
  return (
    answerReviewUiKeyForField(field) !== null || field.startsWith('pageContent.')
  );
}