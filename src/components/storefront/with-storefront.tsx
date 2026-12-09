import { notFound } from 'next/navigation';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { OnboardingApp } from '@/components/onboarding/onboarding-app';
import { StorefrontShell } from './storefront-shell';
import { articlesPromoEnabled } from '@/lib/storefront/storefront-site';
import { serverListPublishedArticles } from '@/lib/server/backend-server';
import { StorefrontFrame, type StorefrontNavId } from '@/components/storefront/storefront-frame';
import { StorefrontProviders } from '@/components/storefront/storefront-providers';
import type { SiteConfig } from '@/lib/site-config';
import { SiteAnalytics } from '@/components/analytics/site-analytics';
import { mergeAnalyticsSettings } from '@/lib/site-config-commerce';

type View = 'home' | 'shop' | 'about' | 'contact';

export async function StorefrontPage({ view }: { view: View }) {
  const config = await loadSiteConfigFromDisk();
  if (!config) {
    return <OnboardingApp />;
  }
  const analytics = mergeAnalyticsSettings(config.analytics);
  const gaId = analytics.googleAnalyticsMeasurementId?.trim() || undefined;

  let homeArticles: { id: string; slug: string; title: string; summary?: string | null }[] = [];
  if (view === 'home' && articlesPromoEnabled(config)) {
    const rows = (await serverListPublishedArticles(config.companyId)) ?? [];
    homeArticles = rows.map((a) => ({
      id: a.id,
      slug: a.slug,
      title: a.title,
      summary: a.excerpt ?? null,
    }));
  }

  return (
    <StorefrontProviders>
      <SiteAnalytics gaId={gaId} vercelAnalytics={analytics.vercelAnalytics} />
      <StorefrontShell
        config={config}
        view={view}
        homeArticles={homeArticles}
        hasArticles={homeArticles.length > 0}
      />
    </StorefrontProviders>
  );
}

export async function requireSiteConfig(): Promise<SiteConfig | null> {
  return loadSiteConfigFromDisk();
}

/** Shared storefront chrome (auth header/footer) for product, blog, checkout, etc. */
export async function StorefrontChildPage({
  children,
  activeNav = false,
  mainClassName,
}: {
  children: React.ReactNode;
  activeNav?: StorefrontNavId;
  mainClassName?: string;
}) {
  const config = await loadSiteConfigFromDisk();
  if (!config) notFound();
  const analytics = mergeAnalyticsSettings(config.analytics);
  const gaId = analytics.googleAnalyticsMeasurementId?.trim() || undefined;
  let hasArticles = false;
  if (articlesPromoEnabled(config)) {
    const rows = (await serverListPublishedArticles(config.companyId)) ?? [];
    hasArticles = rows.length > 0;
  }

  return (
    <StorefrontProviders>
      <SiteAnalytics gaId={gaId} vercelAnalytics={analytics.vercelAnalytics} />
      <StorefrontFrame
        config={config}
        activeNav={activeNav}
        mainClassName={mainClassName}
        hasArticles={hasArticles}
      >
        {children}
      </StorefrontFrame>
    </StorefrontProviders>
  );
}