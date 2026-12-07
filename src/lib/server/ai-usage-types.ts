import type { AiPlanId } from '@/config/ai-allowances';
import { AI_PLANS, planMonthlyLimit } from '@/config/ai-allowances';

export type CompanyAiUsage = {
  companyId: string;
  planId: AiPlanId;
  /** YYYY-MM */
  periodKey: string;
  monthlyUsed: number;
  creditBalance: number;
};

export type AiUsageStatus = {
  planId: AiPlanId;
  monthlyLimit: number;
  monthlyUsed: number;
  monthlyRemaining: number;
  creditBalance: number;
  totalRemaining: number;
  canConsume: boolean;
  periodKey: string;
};

export function aiUsageStatus(usage: CompanyAiUsage): AiUsageStatus {
  const limit = planMonthlyLimit(usage.planId);
  const monthlyRemaining = Math.max(0, limit - usage.monthlyUsed);
  const totalRemaining = monthlyRemaining + usage.creditBalance;
  return {
    planId: usage.planId,
    monthlyLimit: limit,
    monthlyUsed: usage.monthlyUsed,
    monthlyRemaining,
    creditBalance: usage.creditBalance,
    totalRemaining,
    canConsume: totalRemaining > 0,
    periodKey: usage.periodKey,
  };
}

export class AiAllowanceExceededError extends Error {
  readonly code = 'AI_ALLOWANCE_EXCEEDED';
  readonly status: AiUsageStatus;

  constructor(status: AiUsageStatus) {
    super('AI monthly allowance and credits are used up.');
    this.name = 'AiAllowanceExceededError';
    this.status = status;
  }
}

export function allowanceExceededBody(status: AiUsageStatus) {
  return {
    error: 'AI monthly allowance and credits are used up.',
    code: 'AI_ALLOWANCE_EXCEEDED',
    usage: status,
    upgradeHint:
      'Upgrade your plan (Start R99, Grow R249, Business R449) or buy a credit pack to continue.',
  };
}

export function isValidPlanId(id: string): id is AiPlanId {
  return id in AI_PLANS;
}