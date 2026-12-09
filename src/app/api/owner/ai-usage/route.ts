import { NextResponse } from 'next/server';
import {
  AI_CREDIT_PACKS,
  AI_PLANS,
  type AiPlanId,
} from '@/config/ai-allowances';
import {
  aiUsageStatus,
  aiUsageStatusFromSnapshot,
  getCompanyAiUsage,
  saveCompanyAiUsage,
} from '@/lib/server/ai-usage-store';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { mockApiEnabled, mockBackend } from '@/lib/server/mock-backend';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import {
  aiUsageBackendEnabled,
  backendGetAiUsageSnapshot,
} from '@/lib/server/ai-usage-backend';
import { isAiAllowanceError, aiAllowanceResponse } from '@/lib/server/ai-usage-guard';

export async function GET(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const auth = { accessToken: owner.accessToken, companyId: owner.companyId };

    if (aiUsageBackendEnabled() && !mockApiEnabled()) {
      const snap = await backendGetAiUsageSnapshot(auth);
      const status = aiUsageStatusFromSnapshot(owner.companyId, snap);
      const plan = AI_PLANS[status.planId];
      return NextResponse.json({
        ...status,
        planLabel: plan.label,
        planPriceZar: plan.priceZar,
        plans: Object.values(AI_PLANS),
        creditPacks: AI_CREDIT_PACKS,
      });
    }

    const usage = await getCompanyAiUsage(owner.companyId, auth);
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
    if (isAiAllowanceError(err)) {
      return aiAllowanceResponse(err);
    }
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 500,
      code: 'ai_usage_load_failed',
      userMessage: 'Failed to load usage',
    });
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
    const body = (await request.json()) as { planId?: AiPlanId; provider?: 'yoco' | 'payfast' };
    if (!body.planId || !AI_PLANS[body.planId]) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    }
    if (body.planId === 'news') {
      return NextResponse.json(
        { error: 'News publisher plan checkout is not available yet. Contact support or choose another plan.' },
        { status: 400 }
      );
    }
    if (aiUsageBackendEnabled() && !mockApiEnabled()) {
      if (body.planId === 'free') {
        return NextResponse.json({ error: 'Use a paid plan for checkout' }, { status: 400 });
      }
      const { backendAiPlanCheckout } = await import('@/lib/server/ai-usage-backend');
      const origin = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
      const payload = await backendAiPlanCheckout(
        { accessToken: owner.accessToken, companyId: owner.companyId },
        {
          planId: body.planId,
          provider: body.provider || 'yoco',
          successUrl: `${origin}/owner?plan=success`,
          cancelUrl: `${origin}/owner?plan=cancel`,
        }
      );
      return NextResponse.json(payload);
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
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 500,
      code: 'ai_usage_plan_failed',
      userMessage: 'Failed to update plan',
    });
  }
}