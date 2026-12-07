import type { MetadataRoute } from 'next';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { fetchPublicProducts } from '@/lib/server/public-api';
import { mockApiEnabled, mockBackend } from '@/lib/server/mock-backend';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const config = await loadSiteConfigFromDisk();
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  if (!config) return [];

  const staticRoutes = ['', '/shop', '/about', '/contact', '/blog', '/checkout'].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
  }));

  let products: { slug: string }[] = [];
  try {
    products = await fetchPublicProducts(config.companySlug);
  } catch {
    if (mockApiEnabled()) {
      products = await mockBackend.publicProducts(config.companySlug);
    }
  }

  const productRoutes = products.map((p) => ({
    url: `${base}/shop/${p.slug}`,
    lastModified: new Date(),
  }));

  return [...staticRoutes, ...productRoutes];
}