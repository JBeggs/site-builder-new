import type { OnboardingState } from './types';

export const BRAND_IMAGE_GENERATION_TIMEOUT_MS = 90_000;
export const BRAND_IMAGE_SLOW_HINT_MS = 20_000;

export function activeBrandImageGenerationKind(
  state: OnboardingState
): 'logo' | 'banner' | undefined {
  if (state.brandImageCursorJob) return state.brandImageCursorJob.kind;
  if (state.pendingImageGeneration) return state.pendingImageGeneration;
  return undefined;
}

export function brandImageGenerationStartedAt(state: OnboardingState): number | undefined {
  if (state.brandImageCursorJob?.startedAt) return state.brandImageCursorJob.startedAt;
  if (state.brandImageGenerationStartedAt) return state.brandImageGenerationStartedAt;
  return undefined;
}

export function brandImageGenerationInFlight(state: OnboardingState): boolean {
  return Boolean(activeBrandImageGenerationKind(state) && !state.imageGenerationError);
}