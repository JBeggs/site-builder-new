import { seedOpeningMessages, languageQuickReplyLabels } from './opening-turn';
import { emptyOnboardingState, type ChatMessage, type OnboardingState } from './types';
import type { OnboardingScreen } from './onboarding-persist';

/** Current + legacy browser keys — safe to remove during setup reset only. */
export const ONBOARDING_LOCAL_STORAGE_KEYS = [
  'sitebuilder_onboarding_image_attachments_v1',
  'sitebuilder_onboarding_progress_v1',
  'sitebuilder_onboarding_progress',
  'sitebuilder_launch_state',
  'sitebuilder_onboarding_v1',
  'sitebuilder_onboarding_v0',
  'site_builder_onboarding',
  'onboarding_progress',
  'onboarding_draft',
] as const;

const SESSION_KEY_PREFIXES = ['sitebuilder_', 'onboarding_', 'sb_ai_'] as const;

export const START_OVER_CONFIRM_EN =
  'Start over? This clears your answers so far.';

export type FreshOnboardingBootstrap = {
  state: OnboardingState;
  messages: ChatMessage[];
  screen: OnboardingScreen;
  quickReplies: string[];
};

export function buildFreshOnboardingBootstrap(): FreshOnboardingBootstrap {
  return {
    state: emptyOnboardingState(),
    messages: seedOpeningMessages(),
    screen: 'chat',
    quickReplies: languageQuickReplyLabels(),
  };
}

/** Remove setup chat progress from local/session storage (not auth, company_id, or cart). */
export function clearOnboardingClientStorage(): void {
  if (typeof window === 'undefined') return;
  for (const key of ONBOARDING_LOCAL_STORAGE_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      if (!key) continue;
      if (SESSION_KEY_PREFIXES.some((p) => key.startsWith(p) || key.includes('onboarding'))) {
        toRemove.push(key);
      }
    }
    for (const key of toRemove) sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}