import { NextResponse } from 'next/server';
import { mockApiEnabled } from '@/lib/server/mock-backend';
import { mockApproveSiteReset } from '@/lib/server/site-reset-tasks';

export async function POST(request: Request) {
  if (!mockApiEnabled() || process.env.E2E_TEST_HELPERS !== 'true') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  let companyId: string;
  try {
    const body = (await request.json()) as { companyId?: string };
    companyId = body.companyId || '';
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (!companyId) {
    return NextResponse.json({ error: 'companyId required' }, { status: 400 });
  }
  const row = mockApproveSiteReset(companyId);
  if (!row) {
    return NextResponse.json({ error: 'No pending site reset task' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, taskId: row.id });
}