import { NextResponse } from 'next/server';
import {
  ensureGuestCartToken,
  removeStorefrontCartItem,
  storefrontCtxFromRequest,
  updateStorefrontCartItem,
} from '@/lib/server/store-commerce';
import { BackendApiError } from '@/lib/server/backend-api-error';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const { productId } = await params;
    const body = (await request.json()) as { quantity?: number };
    const quantity = body.quantity ?? 1;
    let ctx = storefrontCtxFromRequest(request);
    ctx = { ...ctx, guestCartToken: await ensureGuestCartToken(ctx) };
    const cart = await updateStorefrontCartItem(productId, quantity, ctx);
    return NextResponse.json({ cart });
  } catch (e) {
    if (e instanceof BackendApiError) {
      return NextResponse.json({ error: e.userMessage, code: e.code }, { status: e.status });
    }
    const message = e instanceof Error ? e.message : 'Update failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const { productId } = await params;
    let ctx = storefrontCtxFromRequest(request);
    ctx = { ...ctx, guestCartToken: await ensureGuestCartToken(ctx) };
    const cart = await removeStorefrontCartItem(productId, ctx);
    return NextResponse.json({ cart });
  } catch (e) {
    if (e instanceof BackendApiError) {
      return NextResponse.json({ error: e.userMessage, code: e.code }, { status: e.status });
    }
    const message = e instanceof Error ? e.message : 'Remove failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}