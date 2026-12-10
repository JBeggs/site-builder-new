import type { AiPlanId } from '@/config/ai-allowances';
import type { BillingInterval } from '@/config/billing-checkout';
import { ownerFetch } from '@/lib/owner/owner-fetch';

export type OwnerBillingPlan = {
  plan_id: AiPlanId | null;
  interval: BillingInterval | null;
  paid_until: string | null;
  pending_checkout: {
    plan_id: AiPlanId;
    interval: BillingInterval;
    checkout_id: string;
  } | null;
};

export async function fetchOwnerBillingPlan(checkoutId?: string): Promise<OwnerBillingPlan> {
  const qs = checkoutId ? `?checkout_id=${encodeURIComponent(checkoutId)}` : '';
  const res = await ownerFetch(`/api/owner/billing/plan${qs}`);
  const data = (await res.json()) as OwnerBillingPlan & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to load billing plan');
  }
  return data;
}