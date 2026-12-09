import type { OnboardingState } from '@/lib/onboarding/types';
import type { OnboardingBrandImageCursorJob } from './onboarding-brand-image-cursor';
import { stateAfterBrandImages } from './onboarding-brand-image-cursor';
import { packBrandImageCandidatesForClient } from './brand-image-candidate-pack';
import { attachOnboardingResponseMeta } from './onboarding-api-response';
import { imageGenerationPricingNote } from '@/lib/onboarding/onboarding-pricing';

export async function onboardingBrandImageDoneJson(params: {
  kind: 'logo' | 'banner';
  state: OnboardingState;
  imageDataUrls: string[];
  job?: OnboardingBrandImageCursorJob;
  extra?: Record<string, unknown>;
}) {
  const packed = await packBrandImageCandidatesForClient({
    kind: params.kind,
    dataUrls: params.imageDataUrls,
    job: params.job,
    inlinePreviewDataUrls: Boolean(process.env.VERCEL),
  });
  const state = stateAfterBrandImages(
    params.state,
    params.kind,
    packed.previewUrls,
    packed.setId
  );
  return attachOnboardingResponseMeta({
    ok: true as const,
    status: 'done' as const,
    imageUrls: packed.previewUrls,
    candidateFullUrls: packed.fullUrls,
    brandImageCandidateSetId: packed.setId,
    pricingNote: imageGenerationPricingNote(),
    state,
    ...params.extra,
  });
}