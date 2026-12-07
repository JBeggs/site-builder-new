import { NextResponse } from 'next/server';
import type { CartLine } from '@/lib/store/cart-types';
import { readCart, writeCart } from '@/lib/server/store-commerce';

export async function GET() {
  const cart = await readCart();
  return NextResponse.json({ cart });
}

export async function PUT(request: Request) {
  const body = (await request.json()) as { lines?: CartLine[] };
  const lines = Array.isArray(body.lines) ? body.lines : [];
  const cart = await writeCart(lines);
  return NextResponse.json({ cart });
}

export async function DELETE() {
  const cart = await writeCart([]);
  return NextResponse.json({ cart });
}