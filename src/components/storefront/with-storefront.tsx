import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { OnboardingApp } from '@/components/onboarding/onboarding-app';
import { StorefrontShell } from './storefront-shell';
import type { SiteConfig } from '@/lib/site-config';

type View = 'home' | 'shop' | 'about' | 'contact';

export async function StorefrontPage({ view }: { view: View }) {
  const config = await loadSiteConfigFromDisk();
  if (!config) {
    return <OnboardingApp />;
  }
  return <StorefrontShell config={config} view={view} />;
}

export async function requireSiteConfig(): Promise<SiteConfig | null> {
  return loadSiteConfigFromDisk();
}