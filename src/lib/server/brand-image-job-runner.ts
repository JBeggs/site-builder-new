import type { OnboardingState } from '@/lib/onboarding/types';
import {
  pollOnboardingBrandImageCursorJob,
  type OnboardingBrandImageCursorJob,
} from './onboarding-brand-image-cursor';
import {
  brandImageJobPastClientWait,
  writeBrandImageJobCache,
  type BrandImageJobCacheDone,
} from './brand-image-job-result-store';
import { packBrandImageCandidatesForClient } from './brand-image-candidate-pack';
import {
  directImageApiFallbackEnabled,
  generateBrandImagesViaDirectApi,
} from './onboarding-generate-images-shared';
import type { AiImageErrorCode } from './ai-image-errors';

const POLL_SLEEP_MS = 3500;

export type BrandImageJobRunnerContext = {
  kind: 'logo' | 'banner';
  /** Minimal onboarding fields for direct API fallback. */
  state: OnboardingState;
};

async function sleep(ms: number): Promise<void> {
  await new Promise((r) => setTimeout(r, ms));
}

async function storeDone(
  job: OnboardingBrandImageCursorJob,
  kind: 'logo' | 'banner',
  imageDataUrls: string[]
): Promise<BrandImageJobCacheDone> {
  const packed = await packBrandImageCandidatesForClient({
    kind,
    dataUrls: imageDataUrls,
    job,
    inlinePreviewDataUrls: Boolean(process.env.VERCEL),
  });
  const entry: BrandImageJobCacheDone = {
    status: 'done',
    updatedAt: new Date().toISOString(),
    imageDataUrls,
    previewUrls: packed.previewUrls,
    fullUrls: packed.fullUrls,
    setId: packed.setId,
  };
  await writeBrandImageJobCache(job, entry);
  return entry;
}

async function storeFailed(
  job: OnboardingBrandImageCursorJob,
  errorCode: AiImageErrorCode,
  message?: string
): Promise<void> {
  await writeBrandImageJobCache(job, {
    status: 'failed',
    updatedAt: new Date().toISOString(),
    errorCode,
    message,
  });
}

/** Background poller (start route `after`) — keeps working after 202 response on same instance. */
export async function runBrandImageCursorJobToCache(
  job: OnboardingBrandImageCursorJob,
  ctx: BrandImageJobRunnerContext
): Promise<void> {
  await writeBrandImageJobCache(job, {
    status: 'running',
    updatedAt: new Date().toISOString(),
  });

  while (!brandImageJobPastClientWait(job)) {
    const polled = await pollOnboardingBrandImageCursorJob(job);
    if (polled.status === 'running') {
      await writeBrandImageJobCache(job, {
        status: 'running',
        updatedAt: new Date().toISOString(),
        runStatus: polled.runStatus,
      });
      await sleep(POLL_SLEEP_MS);
      continue;
    }
    if (polled.status === 'done') {
      await storeDone(job, ctx.kind, polled.images);
      return;
    }

    if (directImageApiFallbackEnabled()) {
      try {
        const images = await generateBrandImagesViaDirectApi({
          kind: ctx.kind,
          state: ctx.state,
          count: 3,
        });
        if (images.length) {
          await storeDone(job, ctx.kind, images);
          return;
        }
      } catch {
        // fall through
      }
    }

    await storeFailed(job, polled.error.code, polled.error.message);
    return;
  }

  if (directImageApiFallbackEnabled()) {
    try {
      const images = await generateBrandImagesViaDirectApi({
        kind: ctx.kind,
        state: ctx.state,
        count: 3,
      });
      if (images.length) {
        await storeDone(job, ctx.kind, images);
        return;
      }
    } catch {
      // fall through
    }
  }

  await storeFailed(job, 'image_timeout', 'Logo generation timed out');
}