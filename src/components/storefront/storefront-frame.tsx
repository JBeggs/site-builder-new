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
  const showBuilderCredit = featureConsentAccepted(config, 'builder_subdomain_branding');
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

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header style={{ backgroundColor: brandColor }}>
        <div
          className={cn(
            'mx-auto flex max-w-6xl gap-4 px-4',
            headerVariant === 'compact' ? 'flex-row items-center justify-between py-3' : 'flex-col py-6 sm:flex-row sm:items-center sm:justify-between',
            headerVariant === 'centered' && 'flex-col items-center text-center sm:flex-col'
          )}
        >
          <BrandHeader config={config} centered={headerVariant === 'centered'} />
          <div
            className={cn(
              'flex flex-wrap items-center gap-3',
              headerVariant === 'centered' && 'justify-center',
              headerVariant === 'split' && 'w-full justify-between sm:ml-auto sm:w-auto'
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
        <div
          className={cn(
            'mx-auto flex max-w-6xl gap-6',
            footerVariant === 'columns'
              ? 'flex-col md:flex-row md:items-start md:justify-between'
              : 'flex-col md:flex-row md:items-center md:justify-between'
          )}
        >
          <div className="space-y-2 text-sm text-[var(--muted)]">
            <p>
              © {config.name}.
              {showBuilderCredit ? ' Powered by 3Pillars.' : null}
            </p>
            <StorefrontBuiltInFooterAuth />
          </div>
          {showNewsletter && (
            <div className="max-w-md space-y-2">
              <p className="text-sm font-medium text-[var(--foreground)]">Newsletter</p>
              <NewsletterSignup brandColor={brandColor} />
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}

function BrandHeader({ config, centered }: { config: SiteConfig; centered?: boolean }) {
  return (
    <Link href="/" className={cn('flex items-center gap-3', centered && 'flex-col')}>
      {config.logoUrl ? (
        <AppImage
          src={config.logoUrl}
          alt={config.name}
          width={48}
          height={48}
          className="h-12 w-12 rounded-full bg-white object-cover"
        />
      ) : (
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-lg font-bold text-white">
          {config.name.charAt(0)}
        </div>
      )}
      <span className="text-xl font-semibold text-white">{config.name}</span>
    </Link>
  );
}