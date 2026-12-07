import { randomUUID } from 'crypto';
import { assertCanAddProducts, buildProductLimitSnapshot } from '@/lib/commerce/product-limits';
import { productLimitUserMessageLocalized } from '@/lib/i18n/onboarding-assistant-copy';
import type { DraftProduct, OnboardingState, ProductCollectStep } from './types';

export const PRODUCTS_ADD_LATER_OPTION = "I'll add products later";
export const PRODUCTS_ADD_ANOTHER_OPTION = 'Add another product';
export const PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION = 'Use this description';

const SERVICE_HINT =
  /service|consult|book|appointment|salon|therapy|coaching|repair|install|design/i;

export function isServiceOffering(state: OnboardingState): boolean {
  const text = `${state.whatYouSell || ''} ${state.description || ''}`;
  return SERVICE_HINT.test(text);
}

export function buildDescriptionDraft(state: OnboardingState, productName: string): string {
  const topic = state.whatYouSell?.trim() || 'what you offer';
  if (isServiceOffering(state)) {
    return `Draft — edit before saving: ${productName} (${topic}). Describe what's included, duration, and how customers book.`;
  }
  return `Draft — edit before saving: ${productName} (${topic}). Add materials, sizing, or what's in the box.`;
}

export function isProductsPhaseComplete(state: OnboardingState): boolean {
  if (state.productsSkipped) return true;
  if (state.productDraft && Object.keys(state.productDraft).length > 0) return false;
  const step = state.productCollectStep;
  if (step && step !== undefined) return false;
  if (state.products.some((p) => p.confirmed && p.name?.trim())) return true;
  return false;
}

export function productsNeedIntro(state: OnboardingState): boolean {
  return !state.productsSkipped && !state.productCollectStep && state.products.length === 0;
}

export function draftProductFromState(state: OnboardingState): NonNullable<OnboardingState['productDraft']> {
  return { ...(state.productDraft || {}) };
}

export function finalizeDraftAsProduct(
  draft: NonNullable<OnboardingState['productDraft']>
): DraftProduct | null {
  if (!draft.name?.trim() || !draft.price?.trim() || !draft.description?.trim()) return null;
  return {
    localId: randomUUID(),
    name: draft.name.trim(),
    price: draft.price.trim(),
    description: draft.description.trim(),
    imageDataUrl: draft.imageDataUrl,
    stockNote: draft.stockNote,
    variantsNote: draft.variantsNote,
    confirmed: true,
  };
}

export function activeProductStep(state: OnboardingState): ProductCollectStep {
  return state.productCollectStep || 'intro';
}

export function isAddLaterIntent(text: string): boolean {
  return /add products later/i.test(text.trim()) || text.trim() === PRODUCTS_ADD_LATER_OPTION;
}

export function isAddAnotherProductIntent(text: string): boolean {
  return /add another product/i.test(text.trim()) || text.trim() === PRODUCTS_ADD_ANOTHER_OPTION;
}

export function isUseDraftDescriptionIntent(text: string): boolean {
  return (
    /^use this description$/i.test(text.trim()) ||
    text.trim() === PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION
  );
}

/** Owner-entered products only — used at publish time. */
export function ownerProductsForPublish(state: OnboardingState): DraftProduct[] {
  return state.products.filter((p) => p.confirmed && p.name?.trim());
}

/** Onboarding catalog is billed as Free until launch upgrades the site. */
export function onboardingProductLimitMessage(state: OnboardingState): string | null {
  const count = state.products.filter((p) => p.confirmed && p.name?.trim()).length;
  const block = assertCanAddProducts('free', count, 1);
  if (!block) return null;
  const snapshot = buildProductLimitSnapshot('free', count);
  const upgradeLimit = block.upgradeLimit;
  const upgrade =
    block.upgradePlanId && upgradeLimit !== undefined
      ? { id: block.upgradePlanId, limit: upgradeLimit }
      : undefined;
  return productLimitUserMessageLocalized(state.chatLanguage, snapshot, upgrade);
}