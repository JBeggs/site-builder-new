import { NextResponse } from 'next/server';
import {
  addStorefrontCartItem,
  ensureGuestCartToken,
  storefrontCtxFromRequest,
} from '@/lib/server/store-commerce';
import { BackendApiError } from '@/lib/server/backend-api-error';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { product_id?: string; quantity?: number };
    const productId = body.product_id || '';
    const quantity = body.quantity ?? 1;
    if (!productId) {
      return NextResponse.json({ error: 'product_id required' }, { status: 400 });
    }
    let ctx = storefrontCtxFromRequest(request);
    const guestCartToken = await ensureGuestCartToken(ctx);
    ctx = { ...ctx, guestCartToken };
    const cart = await addStorefrontCartItem(productId, quantity, ctx);
    return NextResponse.json({ cart });
  } catch (e) {
    if (e instanceof BackendApiError) {
      return NextResponse.json({ error: e.userMessage, code: e.code }, { status: e.status });
    }
    const message = e instanceof Error ? e.message : 'Add failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}