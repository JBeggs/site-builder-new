import { NextResponse } from 'next/server';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { ownerChangeSetSchema } from '@/lib/server/owner-change-schema';
import { applyOwnerChangeSet } from '@/lib/server/owner-apply';
import { aiConfigured } from '@/lib/server/ai-client';
import {
  aiAllowanceResponse,
  assertCanUseAiEdit,
  isAiAllowanceError,
  recordAiEdit,
} from '@/lib/server/ai-usage-guard';

export const maxDuration = 300;

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }
    if (aiConfigured()) {
      await assertCanUseAiEdit(owner.companyId);
    }
    const body = (await request.json()) as { changeSet: unknown };
    const changeSet = ownerChangeSetSchema.parse(body.changeSet);
    const result = await applyOwnerChangeSet({
      changeSet,
      accessToken: owner.accessToken,
      companyId: owner.companyId,
    });
    if (aiConfigured()) {
      await recordAiEdit(owner.companyId);
    }
    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    if (isAiAllowanceError(err)) {
      return aiAllowanceResponse(err);
    }
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Apply failed' },
      { status: 502 }
    );
  }
}