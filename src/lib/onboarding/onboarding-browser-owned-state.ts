import type { OnboardingState } from './types';
import type { ProductDraftFields } from './types';
import { mergeOnboardingBrandImagesIntoState } from './onboarding-brand-image-merge';

export const ONBOARDING_BROWSER_IMAGE_PLACEHOLDER = '[stored-in-browser]';

function isBrowserImagePlaceholder(value: string | undefined): boolean {
  return !value?.trim() || value === ONBOARDING_BROWSER_IMAGE_PLACEHOLDER;
}

function mergeProductDraftImage(
  browser: ProductDraftFields | undefined,
  server: ProductDraftFields | undefined
): ProductDraftFields | undefined {
  if (!server) return browser;
  if (
    browser?.imageDataUrl &&
    isBrowserImagePlaceholder(server.imageDataUrl)
  ) {
    return { ...server, imageDataUrl: browser.imageDataUrl };
  }
  return server;
}

function mergeProductListImages(
  browserProducts: OnboardingState['products'],
  serverProducts: OnboardingState['products']
): OnboardingState['products'] {
  const byId = new Map(browserProducts.map((p) => [p.localId, p]));
  return serverProducts.map((sp) => {
    const bp = byId.get(sp.localId);
    if (bp?.imageDataUrl && isBrowserImagePlaceholder(sp.imageDataUrl)) {
      return { ...sp, imageDataUrl: bp.imageDataUrl };
    }
    return sp;
  });
}

/**
 * Apply server/chat state updates while keeping secrets and blobs that only exist in the browser.
 * The server never re-supplies password, tokens, or product image data URLs after sanitization.
 */
export function mergeOnboardingStatePreservingBrowserFields(
  browserState: OnboardingState,
  serverState: OnboardingState
): OnboardingState {
  const merged = mergeOnboardingBrandImagesIntoState(serverState, browserState);
  return {
    ...merged,
    password: browserState.password,
    accessToken: browserState.accessToken,
    refreshToken: browserState.refreshToken,
    products: mergeProductListImages(browserState.products, merged.products),
    productDraft: mergeProductDraftImage(browserState.productDraft, merged.productDraft),
  };
}