import type { OnboardingState } from '@/lib/onboarding/types';
import {
  brandImageJobLogId,
  type OnboardingBrandImageCursorJob,
} from './onboarding-brand-image-cursor';
import {
  commitOnboardingBrandImageEdit,
  refundOnboardingBrandImageEdit,
} from './onboarding-ai-usage';
import { readBrandImageJobCache, writeBrandImageJobCache } from './brand-image-job-result-store';

const commitInflight = new Map<
  string,
  Promise<{ usageCommitted: true; consumptionId?: string; backendCommitted?: boolean }>
>();

/** Consume one edit after successful image generation (skip if already committed). */
export async function commitBrandImageGenerationUsage(
  usageKey: string,
  job?: Pick<
    OnboardingBrandImageCursorJob,
    'agentId' | 'runId' | 'usageCommitted' | 'consumptionId' | 'backendCommitted'
  >
): Promise<{ usageCommitted: true; consumptionId?: string; backendCommitted?: boolean }> {
  if (job?.usageCommitted) {
    return { usageCommitted: true };
  }
  if (job?.consumptionId) {
    return {
      usageCommitted: true,
      consumptionId: job.consumptionId,
      backendCommitted: job.backendCommitted,
    };
  }

  const lockKey = job?.agentId && job?.runId ? brandImageJobLogId(job as OnboardingBrandImageCursorJob) : usageKey;
  const existing = commitInflight.get(lockKey);
  if (existing) return existing;

  const work = (async () => {
    if (job?.agentId && job?.runId) {
      const cached = await readBrandImageJobCache(job);
      if (cached?.status === 'done' && cached.usageCommitted) {
        return { usageCommitted: true as const };
      }
    }
    const committed = await commitOnboardingBrandImageEdit(usageKey);
    if (job?.agentId && job?.runId) {
      const cached = await readBrandImageJobCache(job);
      if (cached?.status === 'done' && !cached.usageCommitted) {
        await writeBrandImageJobCache(job, { ...cached, usageCommitted: true });
      }
    }
    return { usageCommitted: true as const, ...committed };
  })();

  commitInflight.set(lockKey, work);
  try {
    return await work;
  } finally {
    commitInflight.delete(lockKey);
  }
}

export async function refundLegacyBrandImageUsage(
  job?: Pick<OnboardingBrandImageCursorJob, 'usageKey' | 'consumptionId' | 'backendCommitted' | 'usageCommitted'>
): Promise<void> {
  if (!job?.consumptionId || job.usageCommitted) return;
  await refundOnboardingBrandImageEdit(job.usageKey, job.consumptionId, job.backendCommitted);
}

export function stateWithCommittedBrandImageUsage(
  state: OnboardingState,
  usageKey: string,
  commit: { usageCommitted: true; consumptionId?: string; backendCommitted?: boolean }
): OnboardingState {
  const job = state.brandImageCursorJob;
  if (job && job.usageKey === usageKey) {
    return {
      ...state,
      brandImageCursorJob: {
        ...job,
        usageCommitted: true,
        consumptionId: commit.consumptionId ?? job.consumptionId,
        backendCommitted: commit.backendCommitted ?? job.backendCommitted,
      },
    };
  }
  return state;
}