import { notFound } from 'next/navigation';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { aboutPageEnabled } from '@/lib/storefront/storefront-site';
import { StorefrontPage } from '@/components/storefront/with-storefront';

export default async function AboutPage() {
  const config = await loadSiteConfigFromDisk();
  if (!config || !aboutPageEnabled(config)) notFound();
  return <StorefrontPage view="about" />;
}