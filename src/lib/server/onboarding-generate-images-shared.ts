import type { OnboardingState } from '@/lib/onboarding/types';
import type { AiImageErrorCode } from './ai-image-errors';
import { imageGenerationPricingNote } from '@/lib/onboarding/onboarding-pricing';
import { generateOnboardingBrandImages } from './ai-image-client';

export function directImageApiFallbackEnabled(): boolean {
  return Boolean(process.env.AI_API_KEY?.trim());
}

export async function generateBrandImagesViaDirectApi(params: {
  kind: 'logo' | 'banner';
  state: OnboardingState;
  count?: number;
}): Promise<string[]> {
  const state = params.state;
  return generateOnboardingBrandImages({
    kind: params.kind,
    businessName: state.companyName || 'My shop',
    whatYouSell: state.whatYouSell || state.description || 'products and services',
    brandColor: state.brandColor,
    ownerLogoNotes: params.kind === 'logo' ? state.logoGenerationNotes : undefined,
    count: params.count ?? 3,
  });
}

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
      imageGenerationFallback: false,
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