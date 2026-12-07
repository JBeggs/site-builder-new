import Link from 'next/link';
import { StorefrontProviders } from '@/components/storefront/storefront-providers';
import { ThemeToggle } from '@/components/theme/theme-toggle';

export default function AccountLayout({ children }: { children: React.ReactNode }) {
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
        <main className="mx-auto max-w-3xl px-4 py-10">{children}</main>
      </div>
    </StorefrontProviders>
  );
}