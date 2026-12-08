import type { OnboardingState } from '@/lib/onboarding/types';
import type { AiImageErrorCode } from './ai-image-errors';
import { imageGenerationPricingNote } from '@/lib/onboarding/onboarding-pricing';

export function imageGenerationFailurePayload(
  kind: 'logo' | 'banner',
  state: OnboardingState,
  errorCode: AiImageErrorCode,
  allowanceExceeded = false
) {
  return {
    ok: false as const,
    status: 'failed' as const,
    fallback: true,
    errorCode,
    allowanceExceeded,
    pricingNote: imageGenerationPricingNote(),
    state: {
      ...state,
      brandImageCursorJob: undefined,
      pendingImageGeneration: undefined,
      brandImageGenerationStartedAt: undefined,
      imageGenerationFallback: true,
      imageGenerationError: { kind, code: errorCode },
    },
  };
}

export function brandImageConfigured(): boolean {
  return Boolean(
    process.env.CURSOR_API_KEY?.trim() ||
      (process.env.AI_API_KEY?.trim() && process.env.AI_IMAGE_MODEL?.trim())
  );
}