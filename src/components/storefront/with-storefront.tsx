import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { OnboardingApp } from '@/components/onboarding/onboarding-app';
import { StorefrontShell } from './storefront-shell';
import { CartProvider } from '@/components/cart/cart-provider';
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
    <CartProvider>
      <SiteAnalytics gaId={gaId} vercelAnalytics={analytics.vercelAnalytics} />
      <StorefrontShell config={config} view={view} />
    </CartProvider>
  );
}

export async function requireSiteConfig(): Promise<SiteConfig | null> {
  return loadSiteConfigFromDisk();
}