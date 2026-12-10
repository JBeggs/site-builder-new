import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { OnboardingApp } from '@/components/onboarding/onboarding-app';
import { StorefrontShell } from './storefront-shell';
import { articlesPromoEnabled } from '@/lib/storefront/storefront-site';
import { serverListPublishedArticles } from '@/lib/server/backend-server';
import { StorefrontFrame, type StorefrontNavId } from '@/components/storefront/storefront-frame';
import { StorefrontProviders } from '@/components/storefront/storefront-providers';
import type { SiteConfig } from '@/lib/site-config';
import { resolveCommerceForSite } from '@/lib/commerce/resolve-storefront';
import { effectiveStorefrontCommerce } from '@/lib/commerce/storefront-commerce-effective';
import { storefrontCartEnabled } from '@/lib/store/storefront-cart-policy';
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
    const rows = (await serverListPublishedArticles(config.companyId, config.companySlug)) ?? [];
    homeArticles = rows.map((a) => ({
      id: a.id,
      slug: a.slug,
      title: a.title,
      summary: a.excerpt ?? null,
    }));
  }

  const cartEnabled = storefrontCartEnabled(effectiveStorefrontCommerce(resolveCommerceForSite(config)));

  return (
    <StorefrontProviders cartEnabled={cartEnabled}>
      <SiteAnalytics gaId={gaId} vercelAnalytics={analytics.vercelAnalytics} />
      <Suspense
        fallback={
          <div className="flex flex-1 justify-center py-24">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--muted)]" aria-hidden />
          </div>
        }
      >
        <StorefrontShell
          config={config}
          view={view}
          homeArticles={homeArticles}
          hasArticles={homeArticles.length > 0}
          cartEnabled={cartEnabled}
        />
      </Suspense>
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
    const rows = (await serverListPublishedArticles(config.companyId, config.companySlug)) ?? [];
    hasArticles = rows.length > 0;
  }

  const cartEnabled = storefrontCartEnabled(effectiveStorefrontCommerce(resolveCommerceForSite(config)));

  return (
    <StorefrontProviders cartEnabled={cartEnabled}>
      <SiteAnalytics gaId={gaId} vercelAnalytics={analytics.vercelAnalytics} />
      <StorefrontFrame
        config={config}
        activeNav={activeNav}
        mainClassName={mainClassName}
        hasArticles={hasArticles}
        cartEnabled={cartEnabled}
      >
        {children}
      </StorefrontFrame>
    </StorefrontProviders>
  );
}