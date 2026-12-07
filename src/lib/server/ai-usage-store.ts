import { mockApiEnabled } from './mock-backend';
import type { OwnerAiAuth } from './ai-usage-backend';
import {
  aiUsageBackendEnabled,
  backendConsumeAiEdit,
  backendGetAiUsage,
  backendRefundAiEdit,
} from './ai-usage-backend';
import {
  localAddCredits,
  localConsumeOneAiEdit,
  localGetCompanyAiUsage,
  localRefundAiEdit,
  localSaveCompanyAiUsage,
} from './ai-usage-local';

export type { CompanyAiUsage } from './ai-usage-types';
export {
  AiAllowanceExceededError,
  aiUsageStatus,
  allowanceExceededBody,
} from './ai-usage-types';

export function usesBackendAiUsage(companyId: string, auth?: OwnerAiAuth): auth is OwnerAiAuth {
  return (
    aiUsageBackendEnabled() &&
    !mockApiEnabled() &&
    !companyId.startsWith('session:') &&
    Boolean(auth?.accessToken && auth.companyId)
  );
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
  if (aiUsageBackendEnabled() && !mockApiEnabled() && !usage.companyId.startsWith('session:')) {
    return;
  }
  return localSaveCompanyAiUsage(usage);
}

export async function reserveAiEdit(
  companyId: string,
  auth: OwnerAiAuth | undefined,
  source: string
): Promise<{ consumptionId: string }> {
  if (usesBackendAiUsage(companyId, auth)) {
    const result = await backendConsumeAiEdit(auth, { source });
    return { consumptionId: result.consumptionId };
  }
  const result = await localConsumeOneAiEdit(companyId);
  return { consumptionId: result.consumptionId };
}

export async function refundAiEdit(
  companyId: string,
  auth: OwnerAiAuth | undefined,
  consumptionId: string
): Promise<void> {
  if (!consumptionId) return;
  if (usesBackendAiUsage(companyId, auth)) {
    try {
      await backendRefundAiEdit(auth, consumptionId);
    } catch {
      // Backend may not implement refund yet — best-effort
    }
    return;
  }
  await localRefundAiEdit(companyId, consumptionId);
}

export async function addCredits(companyId: string, credits: number): Promise<void> {
  if (aiUsageBackendEnabled() && !mockApiEnabled()) {
    throw new Error('Credits are added by the billing webhook when AI_USAGE_BACKEND is enabled');
  }
  await localAddCredits(companyId, credits);
}