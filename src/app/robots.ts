import type { MetadataRoute } from 'next';

export const dynamic = 'force-dynamic';
export const revalidate = 3600;
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { mergeSeoSettings } from '@/lib/site-config-commerce';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const config = await loadSiteConfigFromDisk();
  const seo = mergeSeoSettings(config?.seo);
  if (seo.noIndex) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${base}/sitemap.xml`,
  };
}