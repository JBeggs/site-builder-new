import {
  DEFAULT_AI_PLAN_ID,
  type AiPlanId,
} from '@/config/ai-allowances';
import { BackendApiError, parseBackendErrorResponse } from './backend-api-error';
import type { CompanyAiUsage } from './ai-usage-types';
import {
  AiAllowanceExceededError,
  aiUsageStatus,
  isValidPlanId,
} from './ai-usage-types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export function aiUsageBackendEnabled(): boolean {
  return process.env.AI_USAGE_BACKEND === 'true';
}

export type OwnerAiAuth = {
  accessToken: string;
  companyId: string;
};

export type AiUsageApiRow = {
  company_id?: string;
  ai_plan_id?: string;
  plan_id?: string;
  ai_period_key?: string;
  period_key?: string;
  ai_monthly_used?: number;
  monthly_used?: number;
  ai_credit_balance?: number;
  credit_balance?: number;
  monthly_limit?: number;
};

export type ConsumeApiData = AiUsageApiRow & {
  consumption_id?: string;
};

function unwrapData<T>(payload: unknown): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

export function mapUsageRow(companyId: string, row: AiUsageApiRow): CompanyAiUsage {
  const planRaw = row.ai_plan_id || row.plan_id || DEFAULT_AI_PLAN_ID;
  return {
    companyId,
    planId: isValidPlanId(planRaw) ? planRaw : DEFAULT_AI_PLAN_ID,
    periodKey: row.ai_period_key || row.period_key || '',
    monthlyUsed: row.ai_monthly_used ?? row.monthly_used ?? 0,
    creditBalance: row.ai_credit_balance ?? row.credit_balance ?? 0,
  };
}

async function aiFetch<T>(
  path: string,
  auth: OwnerAiAuth,
  init: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${auth.accessToken}`,
    'X-Company-Id': auth.companyId,
    ...(init.headers as Record<string, string>),
  };
  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 402) {
      const body = data as {
        data?: AiUsageApiRow;
        usage?: AiUsageApiRow;
        error?: { code?: string };
      };
      const row = body.data || body.usage || unwrapData<AiUsageApiRow>(data);
      const usage = mapUsageRow(auth.companyId, row || {});
      throw new AiAllowanceExceededError(aiUsageStatus(usage));
    }
    throw parseBackendErrorResponse(res.status, data);
  }
  return unwrapData<T>(data);
}

export async function backendGetAiUsage(auth: OwnerAiAuth): Promise<CompanyAiUsage> {
  const row = await aiFetch<AiUsageApiRow>('/v1/companies/me/ai-usage/', auth, {
    method: 'GET',
  });
  return mapUsageRow(auth.companyId, row);
}

export async function backendConsumeAiEdit(
  auth: OwnerAiAuth,
  body: { source: string; idempotency_key?: string }
): Promise<{ usage: CompanyAiUsage; consumptionId: string }> {
  const row = await aiFetch<ConsumeApiData>('/v1/companies/me/ai-usage/consume/', auth, {
    method: 'POST',
    body: JSON.stringify({
      source: body.source,
      idempotency_key: body.idempotency_key,
    }),
  });
  const consumptionId = row.consumption_id;
  if (!consumptionId) {
    throw new BackendApiError({
      status: 502,
      code: 'invalid_consume_response',
      userMessage: 'AI usage consume response missing consumption_id',
    });
  }
  return {
    usage: mapUsageRow(auth.companyId, row),
    consumptionId,
  };
}

export async function backendRefundAiEdit(
  auth: OwnerAiAuth,
  consumptionId: string
): Promise<void> {
  await aiFetch<unknown>('/v1/companies/me/ai-usage/refund/', auth, {
    method: 'POST',
    body: JSON.stringify({ consumption_id: consumptionId }),
  });
}

export type CreditCheckoutResult =
  | { completed: true; creditsAdded?: number; message?: string }
  | {
      completed: false;
      packId: string;
      payfastForm?: Record<string, string>;
      yocoCheckoutUrl?: string;
      pendingCredits: number;
      message?: string;
    };

export async function backendAiCreditsCheckout(
  auth: OwnerAiAuth,
  body: {
    packId: string;
    paymentMethod: 'payfast' | 'yoco' | 'cash';
    successUrl?: string;
    cancelUrl?: string;
  }
): Promise<CreditCheckoutResult> {
  const row = await aiFetch<{
    completed?: boolean;
    credits_added?: number;
    pack_id?: string;
    pending_credits?: number;
    payfast_form?: Record<string, string>;
    yoco_checkout_url?: string;
    message?: string;
  }>('/v1/billing/ai-credits/checkout/', auth, {
    method: 'POST',
    body: JSON.stringify({
      pack_id: body.packId,
      payment_method: body.paymentMethod,
      success_url: body.successUrl,
      cancel_url: body.cancelUrl,
    }),
  });

  if (row.completed) {
    return {
      completed: true,
      creditsAdded: row.credits_added,
      message: row.message,
    };
  }
  return {
    completed: false,
    packId: row.pack_id || body.packId,
    pendingCredits: row.pending_credits ?? 0,
    payfastForm: row.payfast_form,
    yocoCheckoutUrl: row.yoco_checkout_url,
    message: row.message,
  };
}

/** Injectable fetch for unit tests */
export type AiUsageBackendClient = {
  getUsage: typeof backendGetAiUsage;
  consume: typeof backendConsumeAiEdit;
  refund: typeof backendRefundAiEdit;
};