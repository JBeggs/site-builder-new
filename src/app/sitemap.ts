import type { MetadataRoute } from 'next';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { fetchPublicProducts } from '@/lib/server/public-api';
import { serverListPublishedArticles } from '@/lib/server/backend-server';
import { normalizeApiList } from '@/lib/server/normalize-api-list';

/** Do not prerender at build — backend may be unreachable on Vercel build workers. */
export const dynamic = 'force-dynamic';
export const revalidate = 3600;

function staticSitemapEntries(base: string): MetadataRoute.Sitemap {
  return ['', '/shop', '/about', '/contact', '/blog', '/checkout'].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
  }));
}

function slugEntries(
  base: string,
  prefix: string,
  items: unknown
): MetadataRoute.Sitemap {
  return normalizeApiList<{ slug?: string | null }>(items)
    .filter((item) => item && typeof item.slug === 'string' && item.slug.length > 0)
    .map((item) => ({
      url: `${base}${prefix}/${item.slug}`,
      lastModified: new Date(),
    }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const staticRoutes = staticSitemapEntries(base);

  let config: Awaited<ReturnType<typeof loadSiteConfigFromDisk>>;
  try {
    config = await loadSiteConfigFromDisk();
  } catch {
    return staticRoutes;
  }

  if (!config) {
    return staticRoutes;
  }

  let productRoutes: MetadataRoute.Sitemap = [];
  try {
    const products = await fetchPublicProducts(config.companySlug);
    productRoutes = slugEntries(base, '/shop', products);
  } catch {
    productRoutes = [];
  }

  let blogRoutes: MetadataRoute.Sitemap = [];
  try {
    const posts = await serverListPublishedArticles(config.companyId);
    blogRoutes = slugEntries(base, '/blog', posts);
  } catch {
    blogRoutes = [];
  }

  return [...staticRoutes, ...productRoutes, ...blogRoutes];
}