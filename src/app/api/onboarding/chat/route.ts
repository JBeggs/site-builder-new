import { NextResponse } from 'next/server';
import { runOnboardingAiTurn } from '@/lib/server/onboarding-ai';
import type { ChatMessage, OnboardingState } from '@/lib/onboarding/types';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';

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

  const result = await runOnboardingAiTurn({ messages, state });
  return NextResponse.json(result);
}