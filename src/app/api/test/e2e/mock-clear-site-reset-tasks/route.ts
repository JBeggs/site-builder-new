import { NextResponse } from 'next/server';
import { mockApiEnabled } from '@/lib/server/mock-backend';
import { mockSiteResetTasksForTests } from '@/lib/server/site-reset-tasks';

export async function POST() {
  if (!mockApiEnabled() || process.env.E2E_TEST_HELPERS !== 'true') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  mockSiteResetTasksForTests().length = 0;
  return NextResponse.json({ ok: true });
}