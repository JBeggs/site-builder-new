import { NextResponse } from 'next/server';
import { rm } from 'fs/promises';
import { mockApiEnabled } from '@/lib/server/mock-backend';
import { serverWritableRoot } from '@/lib/server/server-writable-path';

/** Clears ephemeral SERVER_WRITABLE_ROOT between e2e steps (mock + VERCEL simulation). */
export async function POST() {
  if (!mockApiEnabled() || process.env.E2E_TEST_HELPERS !== 'true') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const root = serverWritableRoot();
  await rm(root, { recursive: true, force: true });
  return NextResponse.json({ ok: true, wiped: root });
}