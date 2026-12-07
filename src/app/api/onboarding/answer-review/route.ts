import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import type { OnboardingState } from '@/lib/onboarding/types';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { buildAnswerReviewProposals } from '@/lib/server/onboarding-answer-review';

export async function POST(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json({ error: 'Site already launched' }, { status: 403 });
  }
  const body = (await request.json()) as { state?: OnboardingState };
  const state = body.state || emptyOnboardingState();
  try {
    const result = await buildAnswerReviewProposals(state);
    return NextResponse.json({
      proposals: result.proposals,
      usesOwnerAiAllowance: result.usedOwnerAiAllowance,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Review failed' },
      { status: 502 }
    );
  }
}