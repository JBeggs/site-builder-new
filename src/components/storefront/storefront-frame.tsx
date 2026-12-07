'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { CartButton, CartDrawer } from '@/components/cart/cart-drawer';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { StorefrontAccountNav } from '@/components/storefront/storefront-account-nav';
import { StorefrontBuiltInFooterAuth } from '@/components/storefront/storefront-built-in-auth';
import type { SiteConfig } from '@/lib/site-config';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';
import { resolveCommerceForSite } from '@/lib/commerce/resolve-storefront';
import { storefrontCartEnabled } from '@/lib/store/storefront-cart-policy';
import { AppImage } from '@/components/ui/app-image';
import { NewsletterSignup } from '@/components/storefront/newsletter-signup';
import { cn } from '@/lib/utils';

export type StorefrontNavId =
  | 'home'
  | 'shop'
  | 'about'
  | 'contact'
  | 'blog'
  | 'articles'
  | 'search'
  | false;

interface StorefrontFrameProps {
  config: SiteConfig;
  activeNav?: StorefrontNavId;
  children: ReactNode;
  mainClassName?: string;
}

/**
 * Base storefront chrome for every published (configured) site — header Login/Account, footer Owner login.
 * Used by the main template and all storefront sub-routes (product, blog, checkout).
 */
export function StorefrontFrame({
  config,
  activeNav = false,
  children,
  mainClassName = 'mx-auto max-w-6xl px-4 py-10',
}: StorefrontFrameProps) {
  const brandColor = config.brandColor || '#3B82F6';
  const headerVariant = config.headerVariant || 'balanced';
  const footerVariant = config.footerVariant || 'standard';
  const [cartOpen, setCartOpen] = useState(false);
  const isNews = config.siteMode === 'news';
  const commerce = resolveCommerceForSite(config);
  const cartOn = storefrontCartEnabled(commerce);
  const showNewsletter =
    featureConsentAccepted(config, 'newsletter_signup') && footerVariant !== 'minimal';
  const navLink = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      className={cn(
        'rounded-lg px-3 py-2 text-sm font-medium',
        active ? 'text-white' : 'text-white/80 hover:text-white'
      )}
      style={active ? { backgroundColor: brandColor } : undefined}
    >
      {label}
    </Link>
  );

  const headerIsRow =
    headerVariant === 'compact' || headerVariant === 'split';
  const headerPy =
    headerVariant === 'compact'
      ? 'py-2.5'
      : headerVariant === 'split'
        ? 'py-3'
        : headerVariant === 'centered'
          ? 'py-6'
          : 'py-6 sm:py-6';

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header style={{ backgroundColor: brandColor }}>
        <div
          className={cn(
            'mx-auto flex max-w-6xl gap-4 px-4',
            headerPy,
            headerIsRow && 'flex-row items-center justify-between',
            headerVariant === 'balanced' &&
              'flex-col sm:flex-row sm:items-center sm:justify-between',
            headerVariant === 'centered' &&
              'flex-col items-center text-center'
          )}
        >
          <BrandHeader
            config={config}
            centered={headerVariant === 'centered'}
            compact={headerVariant === 'compact'}
          />
          <div
            className={cn(
              'flex flex-wrap items-center gap-3',
              headerVariant === 'centered' && 'justify-center',
              headerVariant === 'split' && 'justify-end'
            )}
          >
            <nav className="flex flex-wrap gap-2">
              {navLink('/', 'Home', activeNav === 'home')}
              {isNews ? (
                <>
                  {navLink('/articles', 'All stories', activeNav === 'articles')}
                  {navLink('/search', 'Search', activeNav === 'search')}
                </>
              ) : (
                <>
                  {navLink('/shop', 'Shop', activeNav === 'shop')}
                  {navLink('/blog', 'Blog', activeNav === 'blog')}
                </>
              )}
              {navLink('/about', 'About', activeNav === 'about')}
              {navLink('/contact', 'Contact', activeNav === 'contact')}
            </nav>
            <StorefrontAccountNav brandColor={brandColor} />
            {!isNews && cartOn && (
              <CartButton brandColor={brandColor} onOpen={() => setCartOpen(true)} />
            )}
            <div className="rounded-lg bg-white/15 p-0.5 backdrop-blur-sm">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>
      {cartOn && (
        <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} brandColor={brandColor} />
      )}

      <main className={mainClassName}>{children}</main>

      <footer
        className={cn(
          'mt-16 border-t border-[var(--border)] px-4',
          footerVariant === 'minimal' ? 'py-6' : 'py-10'
        )}
      >
        <div className="mx-auto max-w-6xl">
          {footerVariant === 'columns' && (
            <div className="mb-8 grid gap-6 sm:grid-cols-2 md:grid-cols-3">
              {[
                { title: 'Shop', links: ['All products', 'New arrivals', 'Sale'] },
                { title: 'Help', links: ['Contact', 'Shipping', 'Returns'] },
                { title: 'Company', links: ['About', 'Blog', 'Careers'] },
              ].map((col) => (
                <div key={col.title} className="space-y-2">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{col.title}</p>
                  <ul className="space-y-1 text-sm text-[var(--muted)]">
                    {col.links.map((link) => (
                      <li key={link}>{link}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          <div
            className={cn(
              'flex gap-6',
              footerVariant === 'minimal'
                ? 'flex-col items-center text-center'
                : footerVariant === 'columns'
                  ? 'flex-col border-t border-[var(--border)] pt-6 md:flex-row md:items-center md:justify-between'
                  : 'flex-col md:flex-row md:items-center md:justify-between'
            )}
          >
            <div className="space-y-2 text-sm text-[var(--muted)]">
              <p>© {config.name}.</p>
              {footerVariant === 'minimal' ? null : <StorefrontBuiltInFooterAuth />}
            </div>
            {showNewsletter ? (
              <div className="max-w-md space-y-2">
                <p className="text-sm font-medium text-[var(--foreground)]">Newsletter</p>
                <NewsletterSignup brandColor={brandColor} />
              </div>
            ) : null}
          </div>
        </div>
      </footer>
    </div>
  );
}

function BrandHeader({
  config,
  centered,
  compact,
}: {
  config: SiteConfig;
  centered?: boolean;
  compact?: boolean;
}) {
  const logoSize = compact ? 'h-9 w-9 text-base' : 'h-12 w-12 text-lg';
  const titleSize = compact ? 'text-lg' : 'text-xl';
  return (
    <Link href="/" className={cn('flex items-center gap-3', centered && 'flex-col')}>
      {config.logoUrl ? (
        <AppImage
          src={config.logoUrl}
          alt={config.name}
          width={48}
          height={48}
          className={cn('rounded-full bg-white object-cover', logoSize)}
        />
      ) : (
        <div
          className={cn(
            'flex items-center justify-center rounded-full bg-white/20 font-bold text-white',
            logoSize
          )}
        >
          {config.name.charAt(0)}
        </div>
      )}
      <span className={cn('font-semibold text-white', titleSize)}>{config.name}</span>
    </Link>
  );
}