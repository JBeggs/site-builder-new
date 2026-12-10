import type { MetadataRoute } from 'next';
import { loadPublishedArticlesForDisplay } from '@/lib/server/news-list-load';
import { showDebugErrorsEnabled } from '@/lib/server/show-debug-errors';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { fetchPublicProducts } from '@/lib/server/public-api';
import { normalizeApiList } from '@/lib/server/normalize-api-list';
import {
  absoluteUrl,
  pageSeoEntry,
  productIncludedInSitemap,
  siteHasGlobalNoIndex,
  sitemapPathsForConfig,
} from '@/lib/seo/page-seo';
import type { Product } from '@/lib/types';

/** Do not prerender at build — backend may be unreachable on Vercel build workers. */
export const dynamic = 'force-dynamic';
export const revalidate = 3600;

function staticSitemapEntries(paths: string[]): MetadataRoute.Sitemap {
  return paths.map((path) => ({
    url: absoluteUrl(path),
    lastModified: new Date(),
  }));
}

function slugEntries(
  _base: string,
  prefix: string,
  items: unknown
): MetadataRoute.Sitemap {
  return normalizeApiList<{ slug?: string | null }>(items)
    .filter((item) => item && typeof item.slug === 'string' && item.slug.length > 0)
    .map((item) => ({
      url: absoluteUrl(`${prefix}/${item.slug}`),
      lastModified: new Date(),
    }));
}

async function buildSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  let config: Awaited<ReturnType<typeof loadSiteConfigFromDisk>>;
  try {
    config = await loadSiteConfigFromDisk();
  } catch {
    return staticSitemapEntries(['/']);
  }

  if (!config || siteHasGlobalNoIndex(config)) {
    return staticSitemapEntries(config ? sitemapPathsForConfig(config) : ['/']);
  }

  const staticRoutes = staticSitemapEntries(sitemapPathsForConfig(config));

  let productRoutes: MetadataRoute.Sitemap = [];
  if (config.siteMode !== 'news') {
    try {
      const products = await fetchPublicProducts(config.companySlug);
      const indexable = products.filter((p: Product) => productIncludedInSitemap(config, p));
      productRoutes = slugEntries('', '/shop', indexable);
    } catch {
      productRoutes = [];
    }
  }

  let blogRoutes: MetadataRoute.Sitemap = [];
  if (!pageSeoEntry(config, 'blog')?.noIndex) {
    const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
    if (!loaded.ok) {
      throw new SitemapArticleListError(loaded.message, loaded.debugDetail);
    }
    blogRoutes = slugEntries('', '/blog', loaded.articles);
  }

  return [...staticRoutes, ...productRoutes, ...blogRoutes];
}
class SitemapArticleListError extends Error {
  constructor(
    message: string,
    readonly debugDetail: string | null
  ) {
    super(message);
  }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sitemapXml(entries: MetadataRoute.Sitemap): string {
  let content = '<?xml version="1.0" encoding="UTF-8"?>\n';
  content += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  for (const item of entries) {
    content += '<url>\n';
    content += `<loc>${escapeXml(item.url)}</loc>\n`;
    if (item.lastModified) {
      const serialized =
        item.lastModified instanceof Date ? item.lastModified.toISOString() : item.lastModified;
      content += `<lastmod>${serialized}</lastmod>\n`;
    }
    content += '</url>\n';
  }
  content += '</urlset>\n';
  return content;
}

/** Same failure behaviour as /news-sitemap.xml: 503 with the real error text. */
export async function GET() {
  let entries: MetadataRoute.Sitemap;
  try {
    entries = await buildSitemapEntries();
  } catch (err) {
    if (err instanceof SitemapArticleListError) {
      const body =
        showDebugErrorsEnabled() && err.debugDetail && err.debugDetail !== err.message
          ? `${err.message}\n${err.debugDetail}`
          : err.message;
      return new Response(body, {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
    throw err;
  }
  return new Response(sitemapXml(entries), {
    status: 200,
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}
