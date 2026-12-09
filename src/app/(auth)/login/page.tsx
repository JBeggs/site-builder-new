import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';

export async function generateMetadata(): Promise<Metadata> {
  const config = await loadSiteConfigFromDisk();
  const siteName = config?.name;
  return {
    title: siteName ? `Sign in — ${siteName}` : 'Sign in',
    description: siteName ? `Sign in to ${siteName}` : 'Sign in',
  };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (typeof value === 'string') q.set(key, value);
    else if (Array.isArray(value) && value[0]) q.set(key, value[0]);
  }
  const query = q.toString();
  redirect(query ? `/account/login?${query}` : '/account/login');
}