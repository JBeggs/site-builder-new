import { NextResponse } from 'next/server';
import { runOnboardingAiTurn } from '@/lib/server/onboarding-ai';
import type { ChatMessage, OnboardingState } from '@/lib/onboarding/types';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { aiConfigured } from '@/lib/server/ai-client';
import {
  aiAllowanceResponse,
  isAiAllowanceError,
  onboardingAiUsageKey,
  refundReservedAiEdit,
  reserveOnboardingAiEdit,
} from '@/lib/server/ai-usage-guard';
import {
  sanitizeAssistantReply,
  sanitizeMessagesForServer,
} from '@/lib/onboarding/onboarding-chat-sanitize';

export async function POST(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json({ error: 'Site is already configured' }, { status: 403 });
  }

  const body = (await request.json()) as {
    messages?: ChatMessage[];
    state?: OnboardingState;
  };
  const state = resolvePhaseFromAnswers(body.state || emptyOnboardingState());
  const messages = sanitizeMessagesForServer(body.messages || [], state);

  let consumptionId: string | undefined;
  let backendCommitted: boolean | undefined;
  let usageKey: string | null = null;

  try {
    if (aiConfigured()) {
      usageKey = await onboardingAiUsageKey();
      const reserved = await reserveOnboardingAiEdit(usageKey);
      consumptionId = reserved.consumptionId;
      backendCommitted = reserved.backendCommitted;
    }
    const result = await runOnboardingAiTurn({ messages, state });
    if (aiConfigured() && usageKey && consumptionId && !result.usedAi) {
      await refundReservedAiEdit(usageKey, undefined, consumptionId, backendCommitted);
    }
    const { usedAi: _u, ...payload } = result;
    return NextResponse.json({
      ...payload,
      assistantMessage: sanitizeAssistantReply(payload.assistantMessage, payload.state),
    });
  } catch (err) {
    if (consumptionId && usageKey) {
      await refundReservedAiEdit(usageKey, undefined, consumptionId, backendCommitted).catch(
        () => undefined
      );
    }
    if (isAiAllowanceError(err)) {
      return aiAllowanceResponse(err);
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Chat failed' },
      { status: 500 }
    );
  }
}