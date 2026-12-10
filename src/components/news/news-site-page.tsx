import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { notFound } from 'next/navigation';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { NewsHomeView } from './news-home';
import { serverListPublishedArticles } from '@/lib/server/news-backend';

export async function NewsSiteHomePage() {
  const config = await loadSiteConfigFromDisk();
  const { showNewsPublisherSite } = await import('@/lib/commerce/resolve-storefront');
  if (!config || !showNewsPublisherSite(config)) notFound();
  const articles = await serverListPublishedArticles(config.companyId, config.companySlug);
  return (
    <StorefrontChildPage activeNav="home" mainClassName="mx-auto max-w-6xl px-4 py-8">
      <NewsHomeView
        config={config}
        articles={articles}
        breakingHeadline={config.news?.breakingHeadline}
      />
    </StorefrontChildPage>
  );
}