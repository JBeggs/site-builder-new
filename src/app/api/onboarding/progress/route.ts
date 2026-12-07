import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  clearOnboardingDraft,
  companyToOnboardingHints,
  loadOnboardingDraftFromDisk,
  saveOnboardingDraft,
} from '@/lib/server/onboarding-draft-store';
import { mergeOnboardingStates } from '@/lib/onboarding/sanitize-draft';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { emptyOnboardingState, type OnboardingState } from '@/lib/onboarding/types';
import type { ChatMessage } from '@/lib/onboarding/types';
import { serverGetCompany } from '@/lib/server/backend-server';

export async function GET(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json({ configured: true, draft: null });
  }

  const disk = await loadOnboardingDraftFromDisk();
  let state: OnboardingState = disk?.state
    ? { ...emptyOnboardingState(), ...disk.state, products: disk.state.products || [] }
    : emptyOnboardingState();
  const messages: ChatMessage[] = disk?.messages || [];
  const screen = disk?.screen || 'chat';

  const authorization = request.headers.get('authorization');
  const companyId = request.headers.get('x-company-id');
  if (authorization?.startsWith('Bearer ') && companyId) {
    try {
      const company = await serverGetCompany(
        authorization.slice(7),
        companyId
      );
      state = resolvePhaseFromAnswers(
        mergeOnboardingStates(state, companyToOnboardingHints(company))
      );
    } catch {
      // ignore — draft file / local only
    }
  }

  return NextResponse.json({
    configured: false,
    draft: {
      state,
      messages,
      screen,
      updatedAt: disk?.updatedAt,
    },
  });
}

export async function PUT(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json({ error: 'Site already launched' }, { status: 403 });
  }

  const body = (await request.json()) as {
    state: OnboardingState;
    messages: ChatMessage[];
    screen: 'chat' | 'review' | 'progress';
    accessToken?: string;
    companyId?: string;
    commitToGithub?: boolean;
  };

  const authorization = request.headers.get('authorization');
  const headerCompanyId = request.headers.get('x-company-id');
  const accessToken =
    body.accessToken ||
    (authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined);
  const companyId = body.companyId || headerCompanyId || undefined;

  const result = await saveOnboardingDraft({
    state: resolvePhaseFromAnswers(body.state),
    messages: body.messages || [],
    screen: body.screen || 'chat',
    accessToken,
    companyId,
    commitToGithub: Boolean(body.commitToGithub),
  });

  return NextResponse.json({ ok: true, updatedAt: result.updatedAt });
}

const ONBOARDING_AI_COOKIE = 'sb_ai_session_token';

/** Clear unlaunched setup draft + rotate onboarding AI session (not launched site data). */
export async function DELETE() {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json(
      { error: 'Site already launched — setup reset is not available here.' },
      { status: 403 }
    );
  }
  await clearOnboardingDraft();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ONBOARDING_AI_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}