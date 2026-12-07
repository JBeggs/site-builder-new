import { NextResponse } from 'next/server';
import { createGuestCartSession, storefrontCtxFromRequest } from '@/lib/server/store-commerce';

export async function POST(request: Request) {
  try {
    const ctx = storefrontCtxFromRequest(request);
    const guest_cart_token = await createGuestCartSession(ctx);
    return NextResponse.json({ guest_cart_token }, { status: 201 });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Session failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}