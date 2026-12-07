import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { OnboardingApp } from '@/components/onboarding/onboarding-app';
import { StorefrontShell } from './storefront-shell';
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
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  return (
    <StorefrontProviders>
      <SiteAnalytics gaId={gaId} vercelAnalytics={analytics.vercelAnalytics} />
      <StorefrontShell config={config} view={view} />
    </StorefrontProviders>
  );
}

export async function requireSiteConfig(): Promise<SiteConfig | null> {
  return loadSiteConfigFromDisk();
}