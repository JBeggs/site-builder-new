import { NextResponse } from 'next/server';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { aiConfigured } from '@/lib/server/ai-client';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';
import {
  aiAllowanceResponse,
  isAiAllowanceError,
  ownerAiAuth,
  refundReservedAiEdit,
  reserveOwnerAiEdit,
} from '@/lib/server/ai-usage-guard';

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const body = (await request.json()) as { brief: string; tone?: string };
    const auth = ownerAiAuth(owner);
    let consumptionId: string | undefined;
    if (aiConfigured()) {
      const reserved = await reserveOwnerAiEdit(auth, 'news_writing_assist');
      consumptionId = reserved.consumptionId;
    }
    try {
      const draft = `**${body.brief.slice(0, 80)}**\n\n${body.brief}\n\n(Local news draft — expand with quotes and context. Tone: ${body.tone || 'clear, community-focused'})`;
      return NextResponse.json({
        title: body.brief.split(/[.!?]/)[0]?.trim().slice(0, 120) || 'Story draft',
        content: `<p>${draft.replace(/\n\n/g, '</p><p>')}</p>`,
        excerpt: body.brief.slice(0, 200),
      });
    } catch (inner) {
      if (consumptionId) {
        await refundReservedAiEdit(auth.companyId, auth, consumptionId, false);
      }
      throw inner;
    }
  } catch (err) {
    if (isAiAllowanceError(err)) return aiAllowanceResponse(err);
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 502,
      code: 'news_assist_failed',
      userMessage: 'Assist failed',
    });
  }
}