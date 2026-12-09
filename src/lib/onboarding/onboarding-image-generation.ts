import type { AiImageErrorCode } from '@/lib/server/ai-image-errors';
import { onboardingImageErrorMessage } from '@/lib/i18n/onboarding-image-errors';
import type { OnboardingState } from './types';
import type { OnboardingApiMeta } from './onboarding-debug-types';
import { imageKindLabel } from '@/lib/i18n/onboarding-assistant-copy';

export type GenerateImagesApiResponse = OnboardingApiMeta & {
  ok?: boolean;
  status?: 'running' | 'done' | 'failed';
  runStatus?: string;
  images?: string[];
  imageUrls?: string[];
  candidateFullUrls?: string[];
  brandImageCandidateSetId?: string;
  fallback?: boolean;
  allowanceExceeded?: boolean;
  errorCode?: AiImageErrorCode;
  publicErrorCode?: import('@/lib/onboarding/brand-image-public-error').BrandImagePublicErrorCode;
  httpStatus?: number;
  apiError?: string;
  usage?: { monthlyUsed?: number; monthlyLimit?: number };
  pricingNote?: string;
  state?: OnboardingState;
};

/** Failures use the inline error panel only — no duplicate assistant bubble. */
function brandImageResultCount(data: GenerateImagesApiResponse): number {
  return (
    data.imageUrls?.length ||
    data.images?.length ||
    data.state?.generatedLogoCandidates?.length ||
    data.state?.generatedBannerCandidates?.length ||
    0
  );
}

export function shouldAddChatMessageAfterBrandImageApi(
  data: GenerateImagesApiResponse
): boolean {
  return Boolean(data.ok && data.status === 'done' && brandImageResultCount(data) > 0);
}

export function assistantMessageAfterImageGeneration(
  kind: 'logo' | 'banner',
  data: GenerateImagesApiResponse,
  chatLanguage?: string
): string {
  if (data.ok && brandImageResultCount(data) > 0) {
    const label = imageKindLabel(chatLanguage, kind);
    return `Pick a ${label} option below.${data.pricingNote ? `\n\n${data.pricingNote}` : ''}`;
  }
  const code =
    data.errorCode ||
    (data.allowanceExceeded ? 'image_allowance_exceeded' : 'image_provider_error');
  return onboardingImageErrorMessage(chatLanguage, code);
}