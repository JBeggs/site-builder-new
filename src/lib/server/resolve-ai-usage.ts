import { AI_PLANS, type AiPlanId } from '@/config/ai-allowances';
import { mockApiEnabled } from './mock-backend';
import {
  aiUsageBackendEnabled,
  backendGetAiUsageSnapshot,
  type OwnerAiAuth,
} from './ai-usage-backend';
import {
  aiUsageStatus,
  aiUsageStatusFromSnapshot,
  getCompanyAiUsage,
} from './ai-usage-store';
import { getOrCreateOnboardingAiToken, onboardingAiUsageKey } from './ai-usage-guard';
import type { AiUsageRingModel } from '@/lib/ai/ai-usage-display';

async function ownerFromRequest(request: Request): Promise<OwnerAiAuth | null> {
  const authorization = request.headers.get('authorization');
  const companyId = request.headers.get('x-company-id');
  if (!authorization?.startsWith('Bearer ') || !companyId) return null;
  return { accessToken: authorization.slice(7), companyId };
}

async function backendOnboardingUsage(
  sessionToken: string
): Promise<ReturnType<typeof aiUsageStatusFromSnapshot> | null> {
  if (!aiUsageBackendEnabled() || mockApiEnabled()) return null;
  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';
  try {
    const res = await fetch(
      `${API_BASE_URL}/v1/onboarding/ai-usage/session/?session_token=${encodeURIComponent(sessionToken)}`,
      {
        method: 'GET',
        headers: { 'X-Onboarding-AI-Token': sessionToken },
        cache: 'no-store',
      }
    );
    if (!res.ok) return null;
    const snap = await res.json();
    return aiUsageStatusFromSnapshot('onboarding', snap);
  } catch {
    return null;
  }
}

export async function resolveAiUsageForRequest(
  request: Request
): Promise<(AiUsageRingModel & { planLabel: string }) | null> {
  const owner = await ownerFromRequest(request);

  if (owner) {
    try {
      if (aiUsageBackendEnabled() && !mockApiEnabled()) {
        const snap = await backendGetAiUsageSnapshot(owner);
        const status = aiUsageStatusFromSnapshot(owner.companyId, snap);
        const plan = AI_PLANS[status.planId];
        return {
          scope: 'company',
          monthlyUsed: status.monthlyUsed,
          monthlyLimit: status.monthlyLimit,
          creditBalance: status.creditBalance,
          periodKey: status.periodKey,
          planId: status.planId,
          planLabel: plan.label,
        };
      }
      const usage = await getCompanyAiUsage(owner.companyId, owner);
      const status = aiUsageStatus(usage);
      const plan = AI_PLANS[usage.planId];
      return {
        scope: 'company',
        monthlyUsed: status.monthlyUsed,
        monthlyLimit: status.monthlyLimit,
        creditBalance: status.creditBalance,
        periodKey: status.periodKey,
        planId: status.planId,
        planLabel: plan.label,
      };
    } catch (err) {
      console.warn('[ai-usage] company usage unavailable', err instanceof Error ? err.message : err);
      return null;
    }
  }

  try {
    await getOrCreateOnboardingAiToken();
    const sessionKey = await onboardingAiUsageKey();
    const token = sessionKey.startsWith('onboarding:')
      ? sessionKey.slice('onboarding:'.length)
      : sessionKey.startsWith('session:')
        ? sessionKey.slice('session:'.length)
        : sessionKey;

    const backendStatus = await backendOnboardingUsage(token);
    if (backendStatus) {
      const plan = AI_PLANS[backendStatus.planId];
      return {
        scope: 'onboarding',
        monthlyUsed: backendStatus.monthlyUsed,
        monthlyLimit: backendStatus.monthlyLimit,
        creditBalance: backendStatus.creditBalance,
        periodKey: backendStatus.periodKey,
        planId: backendStatus.planId,
        planLabel: plan.label,
      };
    }

    const usage = await getCompanyAiUsage(sessionKey);
    const status = aiUsageStatus(usage);
    const planId: AiPlanId = usage.planId || 'free';
    return {
      scope: 'onboarding',
      monthlyUsed: status.monthlyUsed,
      monthlyLimit: status.monthlyLimit,
      creditBalance: status.creditBalance,
      periodKey: status.periodKey,
      planId,
      planLabel: AI_PLANS[planId].label,
    };
  } catch (err) {
    console.warn('[ai-usage] onboarding session usage unavailable', err instanceof Error ? err.message : err);
    return null;
  }
}