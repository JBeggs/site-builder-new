import type { AiUsageStatus } from './ai-usage-types';
import {
  aiUsageStatus,
  getCompanyAiUsage,
  reserveAiEdit,
} from './ai-usage-store';
import {
  getOrCreateOnboardingAiToken,
  onboardingAiUsageKey,
  refundReservedAiEdit,
} from './ai-usage-guard';

export type OnboardingImageEditReservation =
  | { allowed: true; status: AiUsageStatus; usageKey: string }
  | { allowed: false; status: AiUsageStatus; usageKey: string };

/** Check allowance only — logo/banner consume on successful generation. */
export async function assertOnboardingBrandImageEditAllowed(): Promise<OnboardingImageEditReservation> {
  const usageKey = await onboardingAiUsageKey();
  const usage = await getCompanyAiUsage(usageKey);
  const status = aiUsageStatus(usage);
  if (!status.canConsume) {
    return { allowed: false, status, usageKey };
  }
  return { allowed: true, status, usageKey };
}

/** Commit one edit after images were produced (idempotent per generation attempt). */
export async function commitOnboardingBrandImageEdit(
  usageKey: string
): Promise<{ consumptionId?: string; backendCommitted?: boolean }> {
  const token = await getOrCreateOnboardingAiToken();
  return reserveAiEdit(usageKey, undefined, 'onboarding_brand_image', token);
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