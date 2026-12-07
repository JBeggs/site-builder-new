import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { StorefrontPage } from '@/components/storefront/with-storefront';
import { NewsSiteHomePage } from '@/components/news/news-site-page';

export default async function HomePage() {
  const config = await loadSiteConfigFromDisk();
  if (config?.siteMode === 'news') {
    return <NewsSiteHomePage />;
  }
  return <StorefrontPage view="home" />;
}