import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { serverListPublishedArticles } from '@/lib/server/news-backend';

export async function GET() {
  const config = await loadSiteConfigFromDisk();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com';
  if (!config || config.siteMode !== 'news') {
    return new Response('Not a news site', { status: 404 });
  }
  const articles = await serverListPublishedArticles(config.companyId, config.companySlug);
  const urls = articles
    .map(
      (a) => `
  <url>
    <loc>${siteUrl}/articles/${a.slug}</loc>
    <news:news>
      <news:publication>
        <news:name>${config.name}</news:name>
        <news:language>${config.preferredLanguage || 'en'}</news:language>
      </news:publication>
      <news:publication_date>${a.published_at || ''}</news:publication_date>
      <news:title>${a.title}</news:title>
    </news:news>
  </url>`
    )
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
  ${urls}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}