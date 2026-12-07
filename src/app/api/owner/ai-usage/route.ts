import { NextResponse } from 'next/server';
import {
  AI_CREDIT_PACKS,
  AI_PLANS,
  type AiPlanId,
} from '@/config/ai-allowances';
import {
  aiUsageStatus,
  getCompanyAiUsage,
  saveCompanyAiUsage,
} from '@/lib/server/ai-usage-store';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { mockApiEnabled, mockBackend } from '@/lib/server/mock-backend';
import { aiUsageBackendEnabled } from '@/lib/server/ai-usage-backend';

export async function GET(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const usage = await getCompanyAiUsage(owner.companyId, {
      accessToken: owner.accessToken,
      companyId: owner.companyId,
    });
    const status = aiUsageStatus(usage);
    const plan = AI_PLANS[usage.planId];
    return NextResponse.json({
      ...status,
      planLabel: plan.label,
      planPriceZar: plan.priceZar,
      plans: Object.values(AI_PLANS),
      creditPacks: AI_CREDIT_PACKS,
    });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Failed to load usage' }, { status: 500 });
  }
}

/** Mock QA only — seed exhausted or healthy usage */
export async function PATCH(request: Request) {
  if (!mockApiEnabled()) {
    return NextResponse.json({ error: 'Not available' }, { status: 404 });
  }
  const { owner } = await assertCanMutateSite(request).catch(() => ({ owner: null }));
  if (!owner) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = (await request.json()) as {
    monthlyUsed?: number;
    creditBalance?: number;
    planId?: AiPlanId;
  };
  const usage = mockBackend.aiUsageSeed(owner.companyId, body);
  return NextResponse.json(aiUsageStatus(usage));
}

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = (await request.json()) as { planId?: AiPlanId };
    if (!body.planId || !AI_PLANS[body.planId]) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    }
    if (aiUsageBackendEnabled() && !mockApiEnabled()) {
      return NextResponse.json(
        { error: 'Plan changes use backend billing checkout' },
        { status: 501 }
      );
    }
    const usage = await getCompanyAiUsage(owner.companyId, {
      accessToken: owner.accessToken,
      companyId: owner.companyId,
    });
    usage.planId = body.planId;
    await saveCompanyAiUsage(usage);
    return NextResponse.json({ ok: true, usage: aiUsageStatus(usage) });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Failed to update plan' }, { status: 500 });
  }
}