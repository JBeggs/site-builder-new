import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { ProductLimitError, buildProductLimitSnapshot } from '@/lib/commerce/product-limits';
import { normalizeOwnerProductWrite } from '@/lib/products/owner-product-write-payload';
import { serverCreateProduct, serverListProducts } from '@/lib/server/backend-server';
import { loadBakedSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { BackendApiError } from '@/lib/server/backend-api-error';
import { backendHttpErrorMessage } from '@/lib/server/backend-http';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import {
  billingPlanIdForOwnerCatalog,
  ownerProductCount,
} from '@/lib/server/product-limit-context';
import type { OwnerProductWriteBody } from '@/lib/products/owner-product-write-payload';

export async function GET(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }
    const planId = await billingPlanIdForOwnerCatalog();
    const count = await ownerProductCount(owner.accessToken, owner.companyId);
    const snapshot = buildProductLimitSnapshot(planId, count);
    return NextResponse.json({ snapshot });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not load product limits' },
      { status: 502 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }
    const body = (await request.json()) as OwnerProductWriteBody;
    const normalized = normalizeOwnerProductWrite(body);
    if ('error' in normalized) {
      return NextResponse.json({ error: normalized.error }, { status: 400 });
    }
    const created = await serverCreateProduct(owner.accessToken, owner.companyId, normalized);
    const products = await serverListProducts(owner.accessToken, owner.companyId);
    const match = products.find((p) => p.id === created.id);
    const baked = await loadBakedSiteConfigFromDisk();
    if (baked?.companySlug) {
      revalidatePath('/shop');
      revalidatePath('/');
    }
    return NextResponse.json({ product: match ?? created }, { status: 201 });
  } catch (err) {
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
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof BackendApiError && err.upstream) {
      return NextResponse.json(
        {
          error: backendHttpErrorMessage(err.upstream.httpStatus, err.upstream.path),
          code: err.code,
        },
        { status: err.upstream.httpStatus }
      );
    }
    if (err instanceof BackendApiError) {
      return NextResponse.json({ error: err.userMessage, code: err.code }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not create product' },
      { status: 502 }
    );
  }
}