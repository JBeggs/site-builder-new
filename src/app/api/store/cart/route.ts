import { NextResponse } from 'next/server';
import type { CartLine } from '@/lib/store/cart-types';
import {
  clearStorefrontCart,
  ensureGuestCartToken,
  readCart,
  storefrontCtxFromRequest,
  writeCartLines,
} from '@/lib/server/store-commerce';
import { BackendApiError } from '@/lib/server/backend-api-error';

function errorResponse(e: unknown) {
  if (e instanceof BackendApiError) {
    return NextResponse.json({ error: e.userMessage, code: e.code }, { status: e.status });
  }
  const message = e instanceof Error ? e.message : 'Cart error';
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET(request: Request) {
  try {
    const ctx = storefrontCtxFromRequest(request);
    const cart = await readCart(ctx);
    return NextResponse.json({ cart });
  } catch (e) {
    return errorResponse(e);
  }
}

/** Bulk replace (legacy QA); production cart uses item routes. */
export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as { lines?: CartLine[] };
    const lines = Array.isArray(body.lines) ? body.lines : [];
    const ctx = storefrontCtxFromRequest(request);
    const cart = await writeCartLines(lines, ctx);
    return NextResponse.json({ cart });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(request: Request) {
  try {
    let ctx = storefrontCtxFromRequest(request);
    ctx = { ...ctx, guestCartToken: await ensureGuestCartToken(ctx) };
    const cart = await clearStorefrontCart(ctx);
    return NextResponse.json({ cart });
  } catch (e) {
    return errorResponse(e);
  }
}