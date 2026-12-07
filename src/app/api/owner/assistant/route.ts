import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { proposeOwnerChanges } from '@/lib/server/owner-ai';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }
    const config = await loadSiteConfigFromDisk();
    if (!config) {
      return NextResponse.json({ error: 'Site not configured' }, { status: 400 });
    }
    const body = (await request.json()) as {
      message: string;
      language?: string;
      history?: { role: 'user' | 'assistant'; content: string }[];
    };
    const result = await proposeOwnerChanges({
      message: body.message,
      language: body.language || config.preferredLanguage || 'en',
      config,
      history: body.history || [],
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Assistant failed' },
      { status: 502 }
    );
  }
}