import type { Metadata } from 'next';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { StorefrontProviders } from '@/components/storefront/storefront-providers';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';
import { SignupClient } from './signup-client';

export async function generateMetadata(): Promise<Metadata> {
  const config = await loadSiteConfigFromDisk();
  const siteName = config?.name;
  const lang = config ? storefrontLang(config) : 'en';
  return {
    title: siteName
      ? `${sfString(lang, 'signupTitle')} — ${siteName}`
      : sfString(lang, 'signupTitle'),
    description: sfString(lang, 'signupSubtitle'),
  };
}

export default async function SignupPage() {
  const config = await loadSiteConfigFromDisk();
  const lang = config ? storefrontLang(config) : 'en';

  return (
    <StorefrontProviders lang={lang}>
      <SignupClient />
    </StorefrontProviders>
  );
}