import type { OnboardingState } from '@/lib/onboarding/types';
import {
  brandImageJobLogId,
  pollOnboardingBrandImageCursorJob,
  type OnboardingBrandImageCursorJob,
} from './onboarding-brand-image-cursor';
import {
  brandImageJobPastClientWait,
  writeBrandImageJobCache,
  type BrandImageJobCacheDone,
} from './brand-image-job-result-store';
import { packBrandImageCandidatesForClient } from './brand-image-candidate-pack';
import { logBrandImageFailure } from './brand-image-debug';

const POLL_SLEEP_MS = 3500;

export type BrandImageJobRunnerContext = {
  kind: 'logo' | 'banner';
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
  let packed: Awaited<ReturnType<typeof packBrandImageCandidatesForClient>>;
  try {
    packed = await packBrandImageCandidatesForClient({
      kind,
      dataUrls: imageDataUrls,
      job,
      inlinePreviewDataUrls: Boolean(process.env.VERCEL),
    });
  } catch (err) {
    logBrandImageFailure('pack_candidates', {
      kind,
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      message: err instanceof Error ? err.message.slice(0, 300) : String(err),
    });
    throw err;
  }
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

/**
 * Best-effort cache warmer on the start Lambda. Does not write failed entries; status
 * polling is authoritative so a premature background miss cannot poison later polls.
 */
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

    logBrandImageFailure('after_job', {
      kind: ctx.kind,
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      code: polled.error.code,
      message: polled.error.message.slice(0, 300),
    });
    return;
  }
}