import type { ChatMessage, OnboardingState } from './types';

export type OnboardingDraftPayload = {
  version: 1;
  updatedAt: string;
  state: OnboardingState;
  messages: ChatMessage[];
  screen: 'chat' | 'review' | 'progress';
};

export function sanitizeOnboardingState(state: OnboardingState): OnboardingState {
  const { password, accessToken, refreshToken, logoDataUrl, ...rest } = state;
  void password;
  void accessToken;
  void refreshToken;
  void logoDataUrl;
  return {
    ...rest,
    products: state.products.map((p) => ({
      ...p,
      imageDataUrl: p.imageDataUrl ? '[stored-locally]' : undefined,
    })),
  };
}

export function mergeOnboardingStates(
  base: OnboardingState,
  incoming: Partial<OnboardingState>
): OnboardingState {
  return {
    ...base,
    ...incoming,
    products: incoming.products?.length ? incoming.products : base.products,
    social: { ...base.social, ...incoming.social },
    pageContent: { ...base.pageContent, ...incoming.pageContent },
    contextSkipped: { ...base.contextSkipped, ...incoming.contextSkipped },
    pageContentSkipped: { ...base.pageContentSkipped, ...incoming.pageContentSkipped },
    password: base.password || incoming.password,
    accessToken: base.accessToken || incoming.accessToken,
    refreshToken: base.refreshToken || incoming.refreshToken,
  };
}