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
export function shouldAddChatMessageAfterBrandImageApi(
  data: GenerateImagesApiResponse
): boolean {
  return Boolean(data.ok && data.status === 'done' && data.images?.length);
}

export function assistantMessageAfterImageGeneration(
  kind: 'logo' | 'banner',
  data: GenerateImagesApiResponse,
  chatLanguage?: string
): string {
  if (data.ok && data.images?.length) {
    const label = imageKindLabel(chatLanguage, kind);
    return `Pick a ${label} option below.${data.pricingNote ? `\n\n${data.pricingNote}` : ''}`;
  }
  const code =
    data.errorCode ||
    (data.allowanceExceeded ? 'image_allowance_exceeded' : 'image_provider_error');
  return onboardingImageErrorMessage(chatLanguage, code);
}