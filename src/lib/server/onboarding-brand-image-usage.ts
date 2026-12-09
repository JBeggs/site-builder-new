import type { OnboardingState } from '@/lib/onboarding/types';
import type { OnboardingBrandImageCursorJob } from './onboarding-brand-image-cursor';
import {
  commitOnboardingBrandImageEdit,
  refundOnboardingBrandImageEdit,
} from './onboarding-ai-usage';

/** Consume one edit after successful image generation (skip if already committed). */
export async function commitBrandImageGenerationUsage(
  usageKey: string,
  job?: Pick<OnboardingBrandImageCursorJob, 'usageCommitted' | 'consumptionId' | 'backendCommitted'>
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
  const committed = await commitOnboardingBrandImageEdit(usageKey);
  return { usageCommitted: true, ...committed };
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