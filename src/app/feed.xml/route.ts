import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { serverListPublishedArticles } from '@/lib/server/news-backend';

export async function GET() {
  const config = await loadSiteConfigFromDisk();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com';
  if (!config) {
    return new Response('Not configured', { status: 404 });
  }
  const articles = await serverListPublishedArticles(config.companyId, config.companySlug);
  const items = articles
    .slice(0, 50)
    .map(
      (a) => `
  <item>
    <title><![CDATA[${a.title}]]></title>
    <link>${siteUrl}/articles/${a.slug}</link>
    <guid>${siteUrl}/articles/${a.slug}</guid>
    <pubDate>${a.published_at ? new Date(a.published_at).toUTCString() : ''}</pubDate>
    <description><![CDATA[${a.excerpt || ''}]]></description>
  </item>`
    )
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>${config.name}</title>
  <link>${siteUrl}</link>
  <description>${config.tagline || config.description}</description>
  ${items}
</channel>
</rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}