import { NextResponse } from 'next/server';
import { mockApiEnabled } from '@/lib/server/mock-backend';
import { setE2eSitemapProductsThrowMessage } from '@/lib/server/public-api';

function helpersDisabled(): boolean {
  return !(mockApiEnabled() && process.env.E2E_TEST_HELPERS === 'true');
}

export async function POST(request: Request) {
  if (helpersDisabled()) {
    return NextResponse.json({ error: 'E2E helpers disabled' }, { status: 404 });
  }
  const body = (await request.json()) as { message?: string };
  const message =
    typeof body.message === 'string' && body.message.trim()
      ? body.message.trim()
      : 'Backend returned 502 for /v1/public/demo-bakery/products/.';
  setE2eSitemapProductsThrowMessage(message);
  return NextResponse.json({ ok: true, message });
}

export async function DELETE() {
  if (helpersDisabled()) {
    return NextResponse.json({ error: 'E2E helpers disabled' }, { status: 404 });
  }
  setE2eSitemapProductsThrowMessage(null);
  return NextResponse.json({ ok: true });
}