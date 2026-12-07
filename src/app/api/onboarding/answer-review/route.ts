import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import type { OnboardingState } from '@/lib/onboarding/types';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { buildAnswerReviewProposals } from '@/lib/server/onboarding-answer-review';

export async function POST(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json(
      { errorCode: 'site_launched', proposals: [], aiStatus: 'none' as const },
      { status: 403 }
    );
  }
  let state: OnboardingState;
  try {
    const body = (await request.json()) as { state?: OnboardingState };
    state = body.state || emptyOnboardingState();
  } catch (err) {
    console.error('[answer-review] invalid request body', err);
    return NextResponse.json(
      { errorCode: 'bad_request', proposals: [], aiStatus: 'none' as const },
      { status: 400 }
    );
  }

  try {
    const result = await buildAnswerReviewProposals(state);
    return NextResponse.json({
      proposals: result.proposals,
      usesOwnerAiAllowance: result.usedOwnerAiAllowance,
      aiStatus: result.aiStatus,
    });
  } catch (err) {
    console.error('[answer-review] unexpected failure', err);
    return NextResponse.json({
      proposals: [],
      usesOwnerAiAllowance: false,
      aiStatus: 'failed' as const,
      errorCode: 'review_unavailable',
    });
  }
}