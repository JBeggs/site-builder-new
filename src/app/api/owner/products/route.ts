import { NextResponse } from 'next/server';
import { ProductLimitError, buildProductLimitSnapshot } from '@/lib/commerce/product-limits';
import { serverCreateProduct, serverListProducts } from '@/lib/server/backend-server';
import { BackendApiError } from '@/lib/server/backend-api-error';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import {
  billingPlanIdForOwnerCatalog,
  ownerProductCount,
} from '@/lib/server/product-limit-context';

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
    const body = (await request.json()) as {
      name: string;
      description: string;
      price: string;
      image: string;
      category: string;
      status?: string;
      in_stock?: boolean;
      stock_quantity?: number | null;
      track_inventory?: boolean;
      sku?: string;
    };
    if (!body.name?.trim() || !body.category) {
      return NextResponse.json({ error: 'Name and category are required' }, { status: 400 });
    }
    const created = await serverCreateProduct(owner.accessToken, owner.companyId, {
      name: body.name.trim(),
      description: body.description?.trim() || body.name.trim(),
      price: body.price?.trim() || '0',
      image: body.image || 'https://placehold.co/600x600/png?text=Product',
      category: body.category,
    });
    const products = await serverListProducts(owner.accessToken, owner.companyId);
    const match = products.find((p) => p.id === created.id);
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
    if (err instanceof BackendApiError) {
      return NextResponse.json(
        { error: err.userMessage, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not create product' },
      { status: 502 }
    );
  }
}