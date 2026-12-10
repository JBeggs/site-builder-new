import type { MetadataRoute } from 'next';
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

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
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
    try {
      const { loadPublishedArticlesForDisplay } = await import('@/lib/server/news-list-load');
      const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
      blogRoutes = loaded.ok ? slugEntries('', '/blog', loaded.articles) : [];
    } catch {
      blogRoutes = [];
    }
  }

  return [...staticRoutes, ...productRoutes, ...blogRoutes];
}