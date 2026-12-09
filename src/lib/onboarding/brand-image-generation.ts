import type { OnboardingState } from './types';

/** Align with server Cursor job budget (15m); mobile networks need headroom. */
export const BRAND_IMAGE_GENERATION_TIMEOUT_MS = 15 * 60 * 1000;
export const BRAND_IMAGE_SLOW_HINT_MS = 20_000;
export const BRAND_IMAGE_POLL_INTERVAL_MS = 4000;
/** Transient poll/network blips (background tab, resize) — not a server failure. */
export const BRAND_IMAGE_POLL_MAX_FAILURES_WHILE_VISIBLE = 20;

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

/** Which branding sub-step owns image errors right now (logo vs banner). */
export function currentBrandingImageSlot(state: OnboardingState): 'logo' | 'banner' | null {
  if (state.phase !== 'logo') return null;
  const step = state.brandingStep || 'logo_intro';
  if (step.startsWith('banner') || step === 'banner_pick') return 'banner';
  return 'logo';
}

export function shouldShowBrandImageGenerationError(state: OnboardingState): boolean {
  const err = state.imageGenerationError;
  if (!err) return false;
  const slot = currentBrandingImageSlot(state);
  return Boolean(slot && err.kind === slot);
}

/** Drop error UI and in-flight jobs for one image kind (e.g. after upload or phase change). */
export function clearBrandImageTransientsForKind(
  state: OnboardingState,
  kind: 'logo' | 'banner'
): OnboardingState {
  const next = { ...state };
  if (next.imageGenerationError?.kind === kind) {
    next.imageGenerationError = undefined;
    next.imageGenerationFallback = false;
  }
  if (next.pendingImageGeneration === kind) {
    next.pendingImageGeneration = undefined;
  }
  if (next.brandImageCursorJob?.kind === kind) {
    next.brandImageCursorJob = undefined;
  }
  if (!next.pendingImageGeneration && !next.brandImageCursorJob) {
    next.brandImageGenerationStartedAt = undefined;
  }
  return next;
}