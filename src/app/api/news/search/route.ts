import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { serverListPublishedArticles } from '@/lib/server/news-backend';

export async function GET(request: Request) {
  const config = await loadSiteConfigFromDisk();
  if (!config || config.siteMode !== 'news') {
    return NextResponse.json({ results: [] });
  }
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').toLowerCase().trim();
  if (q.length < 2) return NextResponse.json({ results: [] });
  const articles = await serverListPublishedArticles(config.companyId, config.companySlug);
  const results = articles
    .filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        (a.excerpt || '').toLowerCase().includes(q) ||
        (a.tags || []).some((t) => t.toLowerCase().includes(q))
    )
    .slice(0, 20)
    .map((a) => ({ slug: a.slug, title: a.title, excerpt: a.excerpt }));
  return NextResponse.json({ results });
}