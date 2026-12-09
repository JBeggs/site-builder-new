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
import { logBrandImageFailure, type BrandImageFailureStep } from './brand-image-debug';
import { httpStatusForBrandImageFailure } from './brand-image-failure-http';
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

function stateAfterBrandImageFailure(
  state: OnboardingState,
  kind: 'logo' | 'banner',
  errorCode: AiImageErrorCode,
  clientDebug: ReturnType<typeof buildOnboardingClientDebugError>
): OnboardingState {
  const brandingStep =
    kind === 'banner'
      ? state.brandingStep?.startsWith('banner')
        ? state.brandingStep
        : 'banner_pick'
      : state.brandingStep && !state.brandingStep.startsWith('banner')
        ? state.brandingStep
        : 'logo_pick';
  return {
    ...state,
    phase: 'logo',
    brandingStep,
    brandImageCursorJob: undefined,
    pendingImageGeneration: undefined,
    brandImageGenerationStartedAt: undefined,
    imageGenerationFallback: false,
    imageGenerationError: {
      kind,
      code: errorCode,
      ...(clientDebug ? { debug: clientDebug } : {}),
    },
  };
}

export type ImageGenerationFailureOptions = {
  allowanceExceeded?: boolean;
  debugMessage?: string;
  step?: BrandImageFailureStep;
  httpStatus?: number;
  classified?: Pick<
    AiImageGenerationError,
    'providerStatus' | 'providerCode' | 'providerMessage' | 'message'
  >;
};

export function imageGenerationFailurePayload(
  kind: 'logo' | 'banner',
  state: OnboardingState,
  errorCode: AiImageErrorCode,
  options: ImageGenerationFailureOptions = {}
) {
  const allowanceExceeded = options.allowanceExceeded ?? false;
  const publicErrorCode = brandImagePublicErrorCode(errorCode);
  const detail =
    options.debugMessage || options.classified?.message || publicErrorCode;
  const httpStatus = options.httpStatus ?? options.classified?.providerStatus;
  const step = options.step ?? 'start';
  logBrandImageFailure(step, {
    kind,
    errorCode,
    httpStatus,
    message: detail.slice(0, 400),
  });
  const clientDebug = buildOnboardingClientDebugError({
    step,
    httpStatus,
    code: options.classified?.providerCode || errorCode,
    message:
      options.classified?.providerMessage?.trim() ||
      (httpStatus ? `${detail} (HTTP ${httpStatus})` : detail),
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
      state: stateAfterBrandImageFailure(state, kind, errorCode, clientDebug),
    },
    {
      step,
      httpStatus,
      code: errorCode,
      message: options.debugMessage || detail,
    }
  );
}

export function httpStatusForImageGenerationFailurePayload(
  payload: ReturnType<typeof imageGenerationFailurePayload>
): number {
  return httpStatusForBrandImageFailure(payload.errorCode, Boolean(payload.allowanceExceeded));
}

export type { BrandImagePublicErrorCode };

export function brandImageConfigured(): boolean {
  return Boolean(
    process.env.CURSOR_API_KEY?.trim() ||
      (process.env.AI_API_KEY?.trim() && process.env.AI_IMAGE_MODEL?.trim())
  );
}