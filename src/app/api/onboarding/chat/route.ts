import { NextResponse } from 'next/server';
import { runOnboardingAiTurn } from '@/lib/server/onboarding-ai';
import type { ChatMessage, OnboardingState } from '@/lib/onboarding/types';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  sanitizeAssistantReply,
  sanitizeMessagesForServer,
} from '@/lib/onboarding/onboarding-chat-sanitize';
import { applyOwnerEmailRegistrationPreflight } from '@/lib/server/onboarding-chat-registration';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';

export async function POST(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { error: 'This site is already set up.' },
        { httpStatus: 403, code: 'site_configured', message: 'Site is already configured' }
      ),
      { status: 403 }
    );
  }

  const body = (await request.json()) as {
    messages?: ChatMessage[];
    state?: OnboardingState;
  };
  let state = resolvePhaseFromAnswers(body.state || emptyOnboardingState());
  const messages = sanitizeMessagesForServer(body.messages || [], state);
  state = await applyOwnerEmailRegistrationPreflight(request, messages, state);

  try {
    const result = await runOnboardingAiTurn({ messages, state });
    const { usedAi: _u, ...payload } = result;
    const assistantMessage = sanitizeAssistantReply(payload.assistantMessage, payload.state);
    return NextResponse.json(
      attachOnboardingResponseMeta({
        ...payload,
        assistantMessage,
        embedPricingPlans: payload.embedPricingPlans,
        pricingPlans: payload.pricingPlans,
        pricingPlansLead: payload.pricingPlansLead,
      })
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Chat failed';
    console.error('[onboarding/chat]', message);
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { error: 'Chat failed. Please try again.' },
        { httpStatus: 500, code: 'chat_failed', message }
      ),
      { status: 500 }
    );
  }
}