import type { OnboardingState } from '@/lib/onboarding/types';
import type { OnboardingBrandImageCursorJob } from './onboarding-brand-image-cursor';
import { brandImageJobLogId } from './onboarding-brand-image-cursor';
import {
  directImageApiFallbackEnabled,
  generateBrandImagesViaDirectApi,
} from './onboarding-generate-images-shared';
import {
  commitBrandImageGenerationUsage,
  stateWithCommittedBrandImageUsage,
} from './onboarding-brand-image-usage';
import { onboardingBrandImageDoneJson } from './brand-image-done-response';
import { writeBrandImageJobCache } from './brand-image-job-result-store';

/** Gemini/direct API path when Cursor agent or artifacts fail. */
export async function tryDirectBrandImageFallback(params: {
  kind: 'logo' | 'banner';
  state: OnboardingState;
  job: OnboardingBrandImageCursorJob;
  logMode: string;
  cursorFailureCode?: string;
}): Promise<Record<string, unknown> | null> {
  if (!directImageApiFallbackEnabled()) return null;
  const { kind, state, job, logMode, cursorFailureCode } = params;
  try {
    const images = await generateBrandImagesViaDirectApi({ kind, state, count: 3 });
    if (!images.length) return null;
    const commit = await commitBrandImageGenerationUsage(job.usageKey, job);
    const stateWithUsage = stateWithCommittedBrandImageUsage(state, job.usageKey, commit);
    const json = await onboardingBrandImageDoneJson({
      kind,
      state: stateWithUsage,
      imageDataUrls: images,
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
      imageDataUrls: images,
      previewUrls: body.imageUrls || [],
      fullUrls: body.candidateFullUrls || [],
      setId: body.brandImageCandidateSetId || '',
      usageCommitted: true,
    });
    console.info('[onboarding/generate-images/status]', {
      kind,
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      mode: logMode,
      cursorFailureCode,
      imageCount: images.length,
    });
    return json;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[onboarding/generate-images/status]', {
      kind,
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      mode: `${logMode}_failed`,
      cursorFailureCode,
      message: message.slice(0, 300),
    });
    return null;
  }
}