import { NextResponse } from 'next/server';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { ownerChangeSetSchema } from '@/lib/server/owner-change-schema';
import { applyOwnerChangeSet } from '@/lib/server/owner-apply';
import { aiConfigured, nonEmptyErrorMessage } from '@/lib/server/ai-client';
import {
  aiAllowanceResponse,
  isAiAllowanceError,
  ownerAiAuth,
  refundReservedAiEdit,
  reserveOwnerAiEdit,
} from '@/lib/server/ai-usage-guard';
import { ProductLimitError } from '@/lib/commerce/product-limits';

export const maxDuration = 300;

export async function POST(request: Request) {
  let consumptionId: string | undefined;
  let backendCommitted: boolean | undefined;
  let authCompanyId: string | undefined;
  let auth: ReturnType<typeof ownerAiAuth> | undefined;

  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }
    auth = ownerAiAuth(owner);
    authCompanyId = auth.companyId;

    if (aiConfigured()) {
      const reserved = await reserveOwnerAiEdit(auth, 'owner_apply');
      consumptionId = reserved.consumptionId;
      backendCommitted = reserved.backendCommitted;
    }

    const body = (await request.json()) as { changeSet: unknown };
    const changeSet = ownerChangeSetSchema.parse(body.changeSet);
    const result = await applyOwnerChangeSet({
      changeSet,
      accessToken: owner.accessToken,
      companyId: owner.companyId,
    });
    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    if (consumptionId && authCompanyId) {
      await refundReservedAiEdit(authCompanyId, auth, consumptionId, backendCommitted).catch(
        () => undefined
      );
    }
    if (err instanceof ProductLimitError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          snapshot: err.block.snapshot,
          upgradePlanId: err.block.upgradePlanId,
          upgradeLimit: err.block.upgradeLimit,
        },
        { status: err.status }
      );
    }
    if (isAiAllowanceError(err)) {
      return aiAllowanceResponse(err);
    }
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: nonEmptyErrorMessage(err, 'Apply failed') },
      { status: 502 }
    );
  }
}