import { NextResponse } from 'next/server';
import { defaultOnboardingAiUsage } from '@/lib/ai/default-ai-usage';
import { AI_PLANS } from '@/config/ai-allowances';
import { resolveAiUsageForRequest } from '@/lib/server/resolve-ai-usage';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';

/** Non-blocking AI allowance snapshot for onboarding session or owner company. */
export async function GET(request: Request) {
  try {
    const usage = await resolveAiUsageForRequest(request);
    if (!usage) {
      const fallback = defaultOnboardingAiUsage();
      return NextResponse.json({
        available: true,
        ...fallback,
        planLabel: AI_PLANS.free.label,
        estimated: true,
      });
    }
    return NextResponse.json({
      available: true,
      ...usage,
    });
  } catch (err) {
    console.warn('[api/ai/usage]', err instanceof Error ? err.message : err);
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { available: false },
        { httpStatus: 200, code: 'ai_usage_unavailable' },
        err
      )
    );
  }
}