import { NextResponse } from 'next/server';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { mockApiEnabled } from '@/lib/server/mock-backend';

export async function GET() {
  if (!mockApiEnabled() || process.env.E2E_TEST_HELPERS !== 'true') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const err = new Error('boom');
  return NextResponse.json(
    attachOnboardingResponseMeta(
      { ok: false, error: 'Could not clear onboarding draft.' },
      { httpStatus: 503, code: 'e2e_forced_failure' },
      err
    ),
    { status: 503 }
  );
}