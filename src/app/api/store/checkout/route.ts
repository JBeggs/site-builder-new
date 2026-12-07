import { NextResponse } from 'next/server';
import type { CheckoutPayload } from '@/lib/store/cart-types';
import { createOrder } from '@/lib/server/store-commerce';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CheckoutPayload;
    const result = await createOrder(body);
    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Checkout failed';
    const status =
      e && typeof e === 'object' && 'status' in e && typeof e.status === 'number'
        ? e.status
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}