import { NextResponse } from 'next/server';
import type { CheckoutPayload } from '@/lib/store/cart-types';
import { createOrder, storefrontCtxFromRequest } from '@/lib/server/store-commerce';
import { BackendApiError } from '@/lib/server/backend-api-error';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CheckoutPayload;
    const ctx = storefrontCtxFromRequest(request);
    const result = await createOrder(body, {
      accessToken: ctx.accessToken,
      guestCartToken: ctx.guestCartToken,
    });
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof BackendApiError) {
      return NextResponse.json({ error: e.userMessage, code: e.code }, { status: e.status });
    }
    const message = e instanceof Error ? e.message : 'Checkout failed';
    const status =
      e && typeof e === 'object' && 'status' in e && typeof e.status === 'number'
        ? e.status
        : 500;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}