import type { OnboardingState } from '@/lib/onboarding/types';
import { AiImageGenerationError, type AiImageErrorCode } from './ai-image-errors';
import {
  brandImagePublicErrorCode,
  type BrandImagePublicErrorCode,
} from './brand-image-public-error';
import {
  attachOnboardingResponseMeta,
  buildOnboardingClientDebugError,
} from './onboarding-api-response';
import { imageGenerationPricingNote } from '@/lib/onboarding/onboarding-pricing';
import { generateOnboardingBrandImages } from './ai-image-client';

/** Primary image provider only when Cursor is not configured (not a runtime fallback). */
export function directImageApiFallbackEnabled(): boolean {
  return Boolean(process.env.AI_API_KEY?.trim() && process.env.AI_IMAGE_MODEL?.trim());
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
  allowanceExceeded = false,
  debugMessage?: string,
  classified?: Pick<
    AiImageGenerationError,
    'providerStatus' | 'providerCode' | 'providerMessage' | 'message'
  >
) {
  const publicErrorCode = brandImagePublicErrorCode(errorCode);
  const detail = debugMessage || classified?.message || publicErrorCode;
  const clientDebug = buildOnboardingClientDebugError({
    httpStatus: classified?.providerStatus,
    code: classified?.providerCode || errorCode,
    message:
      classified?.providerMessage?.trim() ||
      (classified?.providerStatus ? `${detail} (HTTP ${classified.providerStatus})` : detail),
  });
  return attachOnboardingResponseMeta(
    {
      ok: false as const,
      status: 'failed' as const,
      fallback: true,
      errorCode,
      publicErrorCode,
      allowanceExceeded,
      pricingNote: imageGenerationPricingNote(),
      state: {
        ...state,
        brandImageCursorJob: undefined,
        pendingImageGeneration: undefined,
        brandImageGenerationStartedAt: undefined,
        imageGenerationFallback: false,
        imageGenerationError: {
          kind,
          code: errorCode,
          ...(clientDebug ? { debug: clientDebug } : {}),
        },
      },
    },
    { code: errorCode, message: debugMessage || publicErrorCode }
  );
}

export type { BrandImagePublicErrorCode };

export function brandImageConfigured(): boolean {
  return Boolean(
    process.env.CURSOR_API_KEY?.trim() ||
      (process.env.AI_API_KEY?.trim() && process.env.AI_IMAGE_MODEL?.trim())
  );
}