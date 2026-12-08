import type { ChatMessage, OnboardingState } from './types';

export type OnboardingDraftPayload = {
  version: 1;
  updatedAt: string;
  state: OnboardingState;
  messages: ChatMessage[];
  screen: 'chat' | 'review' | 'progress';
};

const LOCAL_IMAGE_PLACEHOLDER = '[stored-in-browser]';

/** Strip secrets and large image blobs before server draft sync (Vercel disk / GitHub). */
export function sanitizeOnboardingState(state: OnboardingState): OnboardingState {
  const {
    password,
    accessToken,
    refreshToken,
    logoDataUrl,
    bannerDataUrl,
    generatedLogoCandidates,
    generatedBannerCandidates,
    ...rest
  } = state;
  void password;
  void accessToken;
  void refreshToken;
  void logoDataUrl;
  void bannerDataUrl;
  void generatedLogoCandidates;
  void generatedBannerCandidates;
  return {
    ...rest,
    products: state.products.map((p) => ({
      ...p,
      imageDataUrl: p.imageDataUrl ? LOCAL_IMAGE_PLACEHOLDER : undefined,
    })),
    ...(state.generatedLogoCandidates?.length
      ? {
          generatedLogoCandidatesCount: state.generatedLogoCandidates.length,
          generatedLogoCandidatesStoredLocally: true as const,
        }
      : {}),
    ...(state.generatedBannerCandidates?.length
      ? {
          generatedBannerCandidatesCount: state.generatedBannerCandidates.length,
          generatedBannerCandidatesStoredLocally: true as const,
        }
      : {}),
    ...(logoDataUrl ? { logoStoredLocally: true as const } : {}),
    ...(bannerDataUrl ? { bannerStoredLocally: true as const } : {}),
  };
}

export function sanitizeOnboardingMessagesForServer(messages: ChatMessage[]): ChatMessage[] {
  return messages.slice(-80).map((m) => {
    if (!m.content.startsWith('data:image')) return m;
    return { ...m, content: LOCAL_IMAGE_PLACEHOLDER };
  });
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