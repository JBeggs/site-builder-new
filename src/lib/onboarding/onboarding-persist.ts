import type { ChatMessage, OnboardingState } from './types';
import { stripBrandCandidatesForLocalStorage } from './onboarding-brand-image-candidate-client';

const STORAGE_KEY = 'sitebuilder_onboarding_progress_v1';

export type OnboardingScreen = 'chat' | 'answer_review' | 'review' | 'progress';

export type OnboardingPersisted = {
  version: 1;
  state: OnboardingState;
  messages: ChatMessage[];
  screen: OnboardingScreen;
};

export function saveOnboardingProgress(payload: {
  state: OnboardingState;
  messages: ChatMessage[];
  screen: OnboardingScreen;
}): void {
  if (typeof window === 'undefined') return;
  try {
    const data: OnboardingPersisted = {
      version: 1,
      state: stripBrandCandidatesForLocalStorage(payload.state),
      messages: payload.messages,
      screen: payload.screen,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function loadOnboardingProgress(): OnboardingPersisted | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OnboardingPersisted;
    if (parsed.version !== 1) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearOnboardingProgress(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}

export { STORAGE_KEY as ONBOARDING_PROGRESS_STORAGE_KEY };

/** @deprecated use saveOnboardingProgress */
export function saveLaunchState(state: OnboardingState): void {
  const existing = loadOnboardingProgress();
  saveOnboardingProgress({
    state,
    messages: existing?.messages || [],
    screen: existing?.screen || 'review',
  });
}