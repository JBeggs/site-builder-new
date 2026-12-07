import {
  AiAllowanceExceededError,
  type AiUsageStatus,
} from './ai-usage-types';
import {
  getOrCreateOnboardingAiToken,
  onboardingAiUsageKey,
  refundReservedAiEdit,
  reserveOnboardingAiEdit,
} from './ai-usage-guard';

export type OnboardingImageEditReservation =
  | { allowed: true; consumptionId?: string; backendCommitted?: boolean; usageKey: string }
  | { allowed: false; status: AiUsageStatus; usageKey: string };

/** Logo/banner generation only — onboarding chat turns must not consume edits. */
export async function reserveOnboardingBrandImageEdit(): Promise<OnboardingImageEditReservation> {
  const usageKey = await onboardingAiUsageKey();
  try {
    const reserved = await reserveOnboardingAiEdit(usageKey);
    return {
      allowed: true,
      consumptionId: reserved.consumptionId,
      backendCommitted: reserved.backendCommitted,
      usageKey,
    };
  } catch (err) {
    if (err instanceof AiAllowanceExceededError) {
      return { allowed: false, status: err.status, usageKey };
    }
    console.warn(
      '[onboarding-ai-usage] reserve failed — allowing brand image generation',
      err instanceof Error ? err.message : err
    );
    return { allowed: true, usageKey };
  }
}

export async function refundOnboardingBrandImageEdit(
  usageKey: string,
  consumptionId: string | undefined,
  backendCommitted?: boolean
): Promise<void> {
  if (!consumptionId) return;
  await refundReservedAiEdit(usageKey, undefined, consumptionId, backendCommitted).catch(
    () => undefined
  );
}

export async function ensureOnboardingAiSessionToken(): Promise<string> {
  return getOrCreateOnboardingAiToken();
}