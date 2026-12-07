import { NextResponse } from 'next/server';
import { runOnboardingAiTurn } from '@/lib/server/onboarding-ai';
import type { ChatMessage, OnboardingState } from '@/lib/onboarding/types';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { aiConfigured } from '@/lib/server/ai-client';
import {
  aiAllowanceResponse,
  assertCanUseAiEdit,
  isAiAllowanceError,
  onboardingAiUsageKey,
  recordAiEdit,
} from '@/lib/server/ai-usage-guard';

export async function POST(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json({ error: 'Site is already configured' }, { status: 403 });
  }

  const body = (await request.json()) as {
    messages?: ChatMessage[];
    state?: OnboardingState;
  };
  const messages = body.messages || [];
  const state = body.state || emptyOnboardingState();

  try {
    let usageKey: string | null = null;
    if (aiConfigured()) {
      usageKey = await onboardingAiUsageKey();
      await assertCanUseAiEdit(usageKey);
    }
    const result = await runOnboardingAiTurn({ messages, state });
    if (aiConfigured() && usageKey && result.usedAi) {
      await recordAiEdit(usageKey);
    }
    const { usedAi: _u, ...payload } = result;
    return NextResponse.json(payload);
  } catch (err) {
    if (isAiAllowanceError(err)) {
      return aiAllowanceResponse(err);
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Chat failed' },
      { status: 500 }
    );
  }
}