import type { Metadata } from 'next';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { LoginClient } from './login-client';

export async function generateMetadata(): Promise<Metadata> {
  const config = await loadSiteConfigFromDisk();
  const siteName = config?.name;
  return {
    title: siteName ? `Sign in — ${siteName}` : 'Sign in',
    description: siteName ? `Owner sign in for ${siteName}` : 'Owner sign in',
  };
}

export default function LoginPage() {
  return <LoginClient />;
}