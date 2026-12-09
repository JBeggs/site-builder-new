import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { StorefrontProviders } from '@/components/storefront/storefront-providers';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { CustomerLoginForm } from '@/components/storefront/customer-login-form';

export async function generateMetadata(): Promise<Metadata> {
  const config = await loadSiteConfigFromDisk();
  const siteName = config?.name;
  return {
    title: siteName ? `Sign in — ${siteName}` : 'Sign in',
    description: siteName ? `Sign in to ${siteName}` : 'Sign in',
  };
}

export default function LoginPage() {
  return (
    <StorefrontProviders>
      <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <header className="border-b border-[var(--border)] px-4 py-4">
          <div className="mx-auto flex max-w-3xl items-center justify-between">
            <Link href="/" className="text-sm font-medium text-[var(--accent)]">
              ← Back to store
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-10">
          <Suspense fallback={<p className="text-sm text-[var(--muted)]">Loading…</p>}>
            <CustomerLoginForm />
          </Suspense>
        </main>
      </div>
    </StorefrontProviders>
  );
}