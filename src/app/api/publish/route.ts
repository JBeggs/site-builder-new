import { NextResponse } from 'next/server';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';

/** Legacy publish endpoint forwards to owner re-publish flow. */
export async function POST(request: Request) {
  try {
    const guard = await assertCanMutateSite(request);
    if (!guard.owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }
    const body = await request.json();
    const confirmUrl = new URL('/api/onboarding/confirm', request.url);
    const patched = new Request(confirmUrl, {
      method: 'PATCH',
      headers: request.headers,
      body: JSON.stringify(body),
    });
    const { PATCH } = await import('../onboarding/confirm/route');
    return PATCH(patched);
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Publish failed' },
      { status: 500 }
    );
  }
}