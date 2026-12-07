import { NextResponse } from 'next/server';
import { resolveAiUsageForRequest } from '@/lib/server/resolve-ai-usage';

/** Non-blocking AI allowance snapshot for onboarding session or owner company. */
export async function GET(request: Request) {
  try {
    const usage = await resolveAiUsageForRequest(request);
    if (!usage) {
      return NextResponse.json({ available: false });
    }
    return NextResponse.json({
      available: true,
      ...usage,
    });
  } catch (err) {
    console.warn('[api/ai/usage]', err instanceof Error ? err.message : err);
    return NextResponse.json({ available: false });
  }
}