import { mockApiEnabled } from './mock-backend';
import type { OwnerAiAuth } from './ai-usage-backend';
import {
  aiUsageBackendEnabled,
  backendConsumeAiEdit,
  backendConsumeOnboardingAiEdit,
  backendGetAiUsage,
  backendMintOnboardingSession,
} from './ai-usage-backend';
import {
  localConsumeOneAiEdit,
  localGetCompanyAiUsage,
  localRefundAiEdit,
  localSaveCompanyAiUsage,
  localAddCredits,
} from './ai-usage-local';

export type { CompanyAiUsage, BackendAiUsageSnapshot } from './ai-usage-types';
export {
  AiAllowanceExceededError,
  aiUsageStatus,
  aiUsageStatusFromSnapshot,
  allowanceExceededBody,
  companyUsageFromSnapshot,
} from './ai-usage-types';

export function usesBackendAiUsage(companyId: string, auth?: OwnerAiAuth): auth is OwnerAiAuth {
  return (
    aiUsageBackendEnabled() &&
    !mockApiEnabled() &&
    !companyId.startsWith('onboarding:') &&
    Boolean(auth?.accessToken && auth.companyId)
  );
}

export function usesBackendOnboardingAi(): boolean {
  return aiUsageBackendEnabled() && !mockApiEnabled();
}

export async function getCompanyAiUsage(
  companyId: string,
  auth?: OwnerAiAuth
): Promise<import('./ai-usage-types').CompanyAiUsage> {
  if (usesBackendAiUsage(companyId, auth)) {
    return backendGetAiUsage(auth);
  }
  return localGetCompanyAiUsage(companyId);
}

export async function saveCompanyAiUsage(
  usage: import('./ai-usage-types').CompanyAiUsage
): Promise<void> {
  if (aiUsageBackendEnabled() && !mockApiEnabled() && !usage.companyId.startsWith('onboarding:')) {
    return;
  }
  return localSaveCompanyAiUsage(usage);
}

/** Consume one edit on the backend (no refund — committed before Gemini). */
export async function reserveAiEdit(
  companyId: string,
  auth: OwnerAiAuth | undefined,
  _source: string,
  onboardingToken?: string
): Promise<{ consumptionId: string; backendCommitted?: boolean }> {
  if (usesBackendAiUsage(companyId, auth)) {
    await backendConsumeAiEdit(auth, 1);
    return { consumptionId: '', backendCommitted: true };
  }
  if (usesBackendOnboardingAi() && onboardingToken) {
    await backendConsumeOnboardingAiEdit(onboardingToken, 1);
    return { consumptionId: '', backendCommitted: true };
  }
  const result = await localConsumeOneAiEdit(companyId);
  return { consumptionId: result.consumptionId, backendCommitted: false };
}

export async function refundAiEdit(
  companyId: string,
  auth: OwnerAiAuth | undefined,
  consumptionId: string,
  backendCommitted?: boolean
): Promise<void> {
  if (backendCommitted || usesBackendAiUsage(companyId, auth)) {
    return;
  }
  if (!consumptionId) return;
  await localRefundAiEdit(companyId, consumptionId);
}

export async function mintOnboardingAiSessionToken(): Promise<string> {
  if (usesBackendOnboardingAi()) {
    try {
      return await backendMintOnboardingSession();
    } catch (err) {
      console.warn(
        '[onboarding-ai-usage] backend session mint failed — using local session allowance',
        err instanceof Error ? err.message : err
      );
    }
  }
  return `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function addCredits(companyId: string, credits: number): Promise<void> {
  if (aiUsageBackendEnabled() && !mockApiEnabled()) {
    throw new Error('Credits are added by the billing webhook when AI_USAGE_BACKEND is enabled');
  }
  await localAddCredits(companyId, credits);
}