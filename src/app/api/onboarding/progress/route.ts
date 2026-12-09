import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  clearOnboardingDraft,
  companyToOnboardingHints,
  loadOnboardingDraft,
  OnboardingDraftSaveError,
  saveOnboardingDraft,
} from '@/lib/server/onboarding-draft-store';
import { mergeOnboardingStates } from '@/lib/onboarding/sanitize-draft';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { emptyOnboardingState, type OnboardingState } from '@/lib/onboarding/types';
import type { ChatMessage } from '@/lib/onboarding/types';
import { serverGetCompany } from '@/lib/server/backend-server';
import { attachOnboardingResponseMeta, onboardingClientMetaOnly } from '@/lib/server/onboarding-api-response';
import { getOrCreateOnboardingAiToken } from '@/lib/server/ai-usage-guard';
import { requestHasBackendSuperuser } from '@/lib/server/backend-superuser';

export const maxDuration = 60;

function progressError(
  status: number,
  code: string,
  message: string,
  extra?: Record<string, unknown>
) {
  return NextResponse.json(
    attachOnboardingResponseMeta({ ok: false, error: message, code, ...extra }, {
      httpStatus: status,
      code,
      message,
    }),
    { status }
  );
}

export async function GET(request: Request) {
  try {
    const configured = await loadSiteConfigFromDisk();
    if (configured) {
      return NextResponse.json({ configured: true, draft: null });
    }

    const sessionToken = await getOrCreateOnboardingAiToken();
    const disk = await loadOnboardingDraft(sessionToken);
    let state: OnboardingState = disk?.state
      ? { ...emptyOnboardingState(), ...disk.state, products: disk.state.products || [] }
      : emptyOnboardingState();
    const messages: ChatMessage[] = disk?.messages || [];
    const screen = disk?.screen || 'chat';

    const authorization = request.headers.get('authorization');
    const companyId = request.headers.get('x-company-id');
    if (authorization?.startsWith('Bearer ') && companyId) {
      try {
        const company = await serverGetCompany(authorization.slice(7), companyId);
        state = resolvePhaseFromAnswers(
          mergeOnboardingStates(state, companyToOnboardingHints(company))
        );
      } catch {
        // ignore — draft file / local only
      }
    }

    return NextResponse.json({
      ...onboardingClientMetaOnly(),
      configured: false,
      draft: {
        state,
        messages,
        screen,
        updatedAt: disk?.updatedAt,
      },
    });
  } catch (err) {
    console.error('[onboarding/progress] GET failed', err);
    return progressError(
      500,
      'draft_load_failed',
      'Could not load onboarding progress. Continue from this browser or try again.'
    );
  }
}

export async function PUT(request: Request) {
  try {
    const configured = await loadSiteConfigFromDisk();
    if (configured) {
      return progressError(403, 'site_configured', 'Site already launched');
    }

    let body: {
      state: OnboardingState;
      messages: ChatMessage[];
      screen: 'chat' | 'review' | 'progress';
      accessToken?: string;
      companyId?: string;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return progressError(
        400,
        'draft_body_invalid',
        'Request body must be JSON onboarding progress.'
      );
    }

    if (!body?.state) {
      return progressError(400, 'draft_state_missing', 'Missing onboarding state in request body.');
    }

    const authorization = request.headers.get('authorization');
    const headerCompanyId = request.headers.get('x-company-id');
    const accessToken =
      body.accessToken ||
      (authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined);
    const companyId = body.companyId || headerCompanyId || undefined;

    const sessionToken = await getOrCreateOnboardingAiToken();
    const result = await saveOnboardingDraft({
      sessionToken,
      state: body.state,
      messages: body.messages || [],
      screen: body.screen || 'chat',
      accessToken,
      companyId,
    });

    return NextResponse.json({
      ...onboardingClientMetaOnly(),
      ok: true,
      updatedAt: result.updatedAt,
      persisted: result.persisted,
      warnings: result.warnings,
    });
  } catch (err) {
    if (err instanceof OnboardingDraftSaveError) {
      return progressError(400, err.code, err.message);
    }
    console.error('[onboarding/progress] PUT failed', err);
    return progressError(
      503,
      'draft_save_failed',
      'Could not save onboarding progress on the server. Your answers are still kept in this browser.'
    );
  }
}

const ONBOARDING_AI_COOKIE = 'sb_ai_session_token';

/** Clear setup draft + rotate onboarding AI session (not launched site-config, company, or repos). */
export async function DELETE(request: Request) {
  try {
    const configured = await loadSiteConfigFromDisk();
    if (configured) {
      const superuser = await requestHasBackendSuperuser(request);
      if (!superuser) {
        return progressError(
          403,
          'superuser_required',
          'Only superusers can start a new site setup after launch.'
        );
      }
    }
    const sessionToken = await getOrCreateOnboardingAiToken();
    await clearOnboardingDraft(sessionToken);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ONBOARDING_AI_COOKIE, '', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
    return res;
  } catch (err) {
    console.error('[onboarding/progress] DELETE failed', err);
    return progressError(503, 'draft_clear_failed', 'Could not clear onboarding draft.');
  }
}