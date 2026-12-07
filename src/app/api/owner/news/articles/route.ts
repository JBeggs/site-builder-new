import { NextResponse } from 'next/server';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import {
  serverCreateArticle,
  serverListOwnerArticles,
} from '@/lib/server/news-backend';

export async function GET(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const articles = await serverListOwnerArticles(owner.accessToken, owner.companyId);
    return NextResponse.json({ articles });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Failed to list articles' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const body = (await request.json()) as {
      title: string;
      content: string;
      excerpt?: string;
      status?: 'draft' | 'scheduled' | 'published';
      category_slug?: string;
      author_name?: string;
      tags?: string[];
      scheduled_at?: string;
      hero_image_url?: string;
    };
    const article = await serverCreateArticle(owner.accessToken, owner.companyId, {
      title: body.title,
      content: body.content,
      excerpt: body.excerpt,
      status: body.status || 'draft',
      category_slug: body.category_slug,
      author_name: body.author_name,
      tags: body.tags,
      scheduled_at: body.scheduled_at,
      hero_image_url: body.hero_image_url,
    });
    return NextResponse.json({ article });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Create failed' },
      { status: 500 }
    );
  }
}