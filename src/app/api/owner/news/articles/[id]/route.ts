import { NextResponse } from 'next/server';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { serverUpdateArticle } from '@/lib/server/news-backend';
import type { NewsArticle } from '@/lib/news/article-types';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id } = await context.params;
    const body = (await request.json()) as Record<string, unknown>;
    const article = (await serverUpdateArticle(
      owner.accessToken,
      owner.companyId,
      id,
      body
    )) as NewsArticle;
    const composerUrl = `/composer?headline=${encodeURIComponent(article.title)}`;
    return NextResponse.json({ article, composerUrl });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Update failed' },
      { status: 500 }
    );
  }
}