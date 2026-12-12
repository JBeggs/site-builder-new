import type { OnboardingState } from './types';
import { loadOnboardingProgress } from './onboarding-persist';
import { mergeOnboardingStatePreservingBrowserFields } from './onboarding-browser-owned-state';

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
  };
  return mergeOnboardingStatePreservingBrowserFields(persisted.state, merged);
}

export function ownerAccountEmailForLaunch(state: OnboardingState): string | undefined {
  return state.email?.trim() || undefined;
}