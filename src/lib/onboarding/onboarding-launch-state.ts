import type { OnboardingState } from './types';
import { loadOnboardingProgress } from './onboarding-persist';
import { mergeOnboardingBrandImagesIntoState } from './onboarding-brand-image-merge';

/**
 * Owner login/register uses `state.email` + `state.password` (never `contactEmail`).
 * Merge persisted browser progress so launch matches the latest review edits.
 */
export function resolveOnboardingStateForLaunch(
  live: OnboardingState
): OnboardingState {
  const persisted = loadOnboardingProgress();
  if (!persisted?.state) {
    return live;
  }
  const merged: OnboardingState = {
    ...persisted.state,
    ...live,
    password: live.password || persisted.state.password,
  };
  return mergeOnboardingBrandImagesIntoState(merged, live);
}

export function ownerAccountEmailForLaunch(state: OnboardingState): string | undefined {
  return state.email?.trim() || undefined;
}