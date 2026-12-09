import type { OnboardingState } from '@/lib/onboarding/types';
import {
  brandImageJobLogId,
  pollOnboardingBrandImageCursorJob,
  type OnboardingBrandImageCursorJob,
} from './onboarding-brand-image-cursor';
import {
  brandImageJobPastClientWait,
  readBrandImageJobCache,
  writeBrandImageJobCache,
  type BrandImageJobCacheDone,
} from './brand-image-job-result-store';
import { onboardingBrandImageDoneJson } from './brand-image-done-response';
import {
  directImageApiFallbackEnabled,
  generateBrandImagesViaDirectApi,
  imageGenerationFailurePayload,
} from './onboarding-generate-images-shared';
import {
  commitBrandImageGenerationUsage,
  refundLegacyBrandImageUsage,
  stateWithCommittedBrandImageUsage,
} from './onboarding-brand-image-usage';
import { imageGenerationPricingNote } from '@/lib/onboarding/onboarding-pricing';
import { attachOnboardingResponseMeta } from './onboarding-api-response';
import { stateAfterBrandImages } from './onboarding-brand-image-cursor';
import { brandImageErrorLogFields } from './brand-image-public-error';
import { AiImageGenerationError } from './ai-image-errors';

async function responseFromCacheDone(
  kind: 'logo' | 'banner',
  state: OnboardingState,
  job: OnboardingBrandImageCursorJob,
  cached: BrandImageJobCacheDone
) {
  const commit = await commitBrandImageGenerationUsage(job.usageKey, job);
  const stateWithUsage = stateWithCommittedBrandImageUsage(state, job.usageKey, commit);
  const merged = stateAfterBrandImages(
    stateWithUsage,
    kind,
    cached.previewUrls,
    cached.setId
  );
  return attachOnboardingResponseMeta({
    ok: true as const,
    status: 'done' as const,
    imageUrls: cached.previewUrls,
    candidateFullUrls: cached.fullUrls,
    brandImageCandidateSetId: cached.setId,
    pricingNote: imageGenerationPricingNote(),
    state: merged,
  });
}

/** Status POST: prefer cached result from background poller, else poll Cursor once. */
export async function handleBrandImageStatusRequest(
  state: OnboardingState
): Promise<Record<string, unknown>> {
  const job = state.brandImageCursorJob;
  if (!job) {
    throw new Error('brand_image_job_missing');
  }
  const kind = job.kind;

  const cached = await readBrandImageJobCache(job);
  if (cached?.status === 'done') {
    console.info('[onboarding/generate-images/status]', {
      kind,
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      mode: 'cache_hit_done',
    });
    return responseFromCacheDone(kind, state, job, cached);
  }
  if (cached?.status === 'failed') {
    await refundLegacyBrandImageUsage(job);
    console.error('[onboarding/generate-images/status]', {
      kind,
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      mode: 'cache_hit_failed',
      ...brandImageErrorLogFields(cached.errorCode),
    });
    return imageGenerationFailurePayload(
      kind,
      state,
      cached.errorCode,
      false,
      cached.message
    );
  }

  if (brandImageJobPastClientWait(job)) {
    if (directImageApiFallbackEnabled()) {
      try {
        const images = await generateBrandImagesViaDirectApi({ kind, state, count: 3 });
        if (images.length) {
          const commit = await commitBrandImageGenerationUsage(job.usageKey, job);
          const stateWithUsage = stateWithCommittedBrandImageUsage(state, job.usageKey, commit);
          return onboardingBrandImageDoneJson({
            kind,
            state: stateWithUsage,
            imageDataUrls: images,
            job,
          });
        }
      } catch {
        // fall through
      }
    }
    await refundLegacyBrandImageUsage(job);
    return imageGenerationFailurePayload(kind, state, 'image_timeout');
  }

  const polled = await pollOnboardingBrandImageCursorJob(job);
  if (polled.status === 'running') {
    await writeBrandImageJobCache(job, {
      status: 'running',
      updatedAt: new Date().toISOString(),
      runStatus: polled.runStatus,
    });
    return attachOnboardingResponseMeta({
      ok: true,
      status: 'running',
      runStatus: polled.runStatus,
      pricingNote: imageGenerationPricingNote(),
      state,
    });
  }

  if (polled.status === 'failed') {
    const cursorCode = polled.error.code;
    if (directImageApiFallbackEnabled()) {
      try {
        const images = await generateBrandImagesViaDirectApi({ kind, state, count: 3 });
        if (images.length) {
          const commit = await commitBrandImageGenerationUsage(job.usageKey, job);
          const stateWithUsage = stateWithCommittedBrandImageUsage(state, job.usageKey, commit);
          return onboardingBrandImageDoneJson({
            kind,
            state: stateWithUsage,
            imageDataUrls: images,
            job,
          });
        }
      } catch (fallbackErr) {
        const message =
          fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr);
        console.error('[onboarding/generate-images/status]', {
          kind,
          jobId: brandImageJobLogId(job),
          runId: job.runId,
          mode: 'direct_api_fallback_failed',
          cursorFailureCode: cursorCode,
          message: message.slice(0, 300),
        });
      }
    }

    await refundLegacyBrandImageUsage(job);
    await writeBrandImageJobCache(job, {
      status: 'failed',
      updatedAt: new Date().toISOString(),
      errorCode: cursorCode,
      message: polled.error.message,
    });
    return imageGenerationFailurePayload(kind, state, cursorCode, false, polled.error.message);
  }

  const commit = await commitBrandImageGenerationUsage(job.usageKey, job);
  const stateWithUsage = stateWithCommittedBrandImageUsage(state, job.usageKey, commit);

  const json = await onboardingBrandImageDoneJson({
    kind,
    state: stateWithUsage,
    imageDataUrls: polled.images,
    job,
  });
  const body = json as {
    imageUrls?: string[];
    candidateFullUrls?: string[];
    brandImageCandidateSetId?: string;
  };
  await writeBrandImageJobCache(job, {
    status: 'done',
    updatedAt: new Date().toISOString(),
    imageDataUrls: polled.images,
    previewUrls: body.imageUrls || [],
    fullUrls: body.candidateFullUrls || [],
    setId: body.brandImageCandidateSetId || '',
  });

  return json;
}

export function classifyBrandImageStatusError(err: unknown): AiImageGenerationError {
  return err instanceof AiImageGenerationError
    ? err
    : new AiImageGenerationError(
        'image_provider_error',
        err instanceof Error ? err.message : 'failed'
      );
}