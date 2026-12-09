import type { OnboardingState } from './types';

const PLACEHOLDER = '[omitted-from-api]';

/** Slim state for generate-images POSTs — avoids huge base64 bodies on mobile. */
export function stateForBrandImageApiRequest(state: OnboardingState): OnboardingState {
  const {
    logoDataUrl,
    bannerDataUrl,
    generatedLogoCandidates,
    generatedBannerCandidates,
    password,
    accessToken,
    refreshToken,
    ...rest
  } = state;
  void logoDataUrl;
  void bannerDataUrl;
  void generatedLogoCandidates;
  void generatedBannerCandidates;
  void password;
  void accessToken;
  void refreshToken;
  return {
    ...rest,
    products: state.products.map((p) => ({
      ...p,
      imageDataUrl: p.imageDataUrl ? PLACEHOLDER : undefined,
    })),
  };
}