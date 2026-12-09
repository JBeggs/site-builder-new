import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { proposeOwnerChanges } from '@/lib/server/owner-ai';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { aiConfigured } from '@/lib/server/ai-client';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import {
  aiAllowanceResponse,
  isAiAllowanceError,
  ownerAiAuth,
  refundReservedAiEdit,
  reserveOwnerAiEdit,
} from '@/lib/server/ai-usage-guard';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';
import { ownerEditorTabContext, type OwnerEditorTabId } from '@/lib/owner/owner-editor-tabs';

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }
    const config = await loadSiteConfigFromDisk();
    if (!config) {
      return NextResponse.json({ error: 'Site not configured' }, { status: 400 });
    }
    if (!featureConsentAccepted(config, 'ai_assisted_edits')) {
      return NextResponse.json(
        {
          error:
            'AI-assisted edits are off for this site. Turn them on under Settings → Feature choices.',
        },
        { status: 403 }
      );
    }
    const body = (await request.json()) as {
      message: string;
      language?: string;
      history?: { role: 'user' | 'assistant'; content: string }[];
      editorTab?: string;
    };
    const auth = ownerAiAuth(owner);
    const meterGemini = aiConfigured();
    const tabNote = body.editorTab
      ? `${ownerEditorTabContext(body.editorTab as OwnerEditorTabId)} `
      : '';
    const result = await proposeOwnerChanges({
      message: tabNote + body.message,
      language: body.language || config.preferredLanguage || 'en',
      config,
      history: body.history || [],
      onBeforeGemini: meterGemini
        ? async () => reserveOwnerAiEdit(auth, 'owner_assistant')
        : undefined,
      onGeminiFailed: meterGemini
        ? async (consumptionId, backendCommitted) =>
            refundReservedAiEdit(auth.companyId, auth, consumptionId, backendCommitted)
        : undefined,
    });
    const { metered: _m, ...payload } = result;
    return NextResponse.json(payload);
  } catch (err) {
    if (isAiAllowanceError(err)) {
      return aiAllowanceResponse(err);
    }
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 502,
      code: 'assistant_failed',
      userMessage: 'Assistant failed',
    });
  }
}