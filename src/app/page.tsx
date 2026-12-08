import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';

export const dynamic = 'force-dynamic';
import { StorefrontPage } from '@/components/storefront/with-storefront';
import { NewsSiteHomePage } from '@/components/news/news-site-page';
import { showNewsPublisherSite } from '@/lib/commerce/resolve-storefront';

export default async function HomePage() {
  const config = await loadSiteConfigFromDisk();
  if (config && showNewsPublisherSite(config)) {
    return <NewsSiteHomePage />;
  }
  return <StorefrontPage view="home" />;
}