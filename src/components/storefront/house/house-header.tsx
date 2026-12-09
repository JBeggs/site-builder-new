'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X, ShoppingBag } from 'lucide-react';
import type { SiteConfig } from '@/lib/site-config';
import { StoreBrandLogo } from '@/components/storefront/house/store-brand-logo';
import { CartButton, CartDrawer } from '@/components/cart/cart-drawer';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { StorefrontAccountNav } from '@/components/storefront/storefront-account-nav';
import { StorefrontHeaderAuthLinks } from '@/components/storefront/storefront-header-auth-links';
import {
  aboutPageEnabled,
  articlesPromoEnabled,
  utilityBarLinks,
} from '@/lib/storefront/storefront-site';
import { storefrontCartEnabled } from '@/lib/store/storefront-cart-policy';
import { resolveCommerceForSite } from '@/lib/commerce/resolve-storefront';
import { cn } from '@/lib/utils';
import type { StorefrontNavId } from '@/components/storefront/storefront-frame';
import { useTheme } from '@/components/theme/theme-provider';
import { brandLinkColor } from '@/lib/theme/brand-ui';

export function HouseHeader({
  config,
  activeNav,
  hasArticles,
}: {
  config: SiteConfig;
  activeNav?: StorefrontNavId;
  hasArticles?: boolean;
}) {
  const brandColor = config.brandColor || '#3B82F6';
  const { resolvedDark } = useTheme();
  const navAccent = brandLinkColor(brandColor, resolvedDark);
  const commerce = resolveCommerceForSite(config);
  const cartOn = storefrontCartEnabled(commerce);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const utility = utilityBarLinks(config);
  const showArticles = articlesPromoEnabled(config) && hasArticles;
  const showAbout = aboutPageEnabled(config);

  const navItems: { href: string; label: string; id: StorefrontNavId }[] = [
    { href: '/', label: 'Home', id: 'home' },
    { href: '/shop', label: 'Products', id: 'shop' },
  ];
  if (showArticles) navItems.push({ href: '/blog', label: 'Articles', id: 'blog' });
  if (showAbout) navItems.push({ href: '/about', label: 'About', id: 'about' });

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--surface)] shadow-sm">
      <div className="text-white" style={{ backgroundColor: brandColor }}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5 text-[10px] sm:text-xs">
          <span className="truncate opacity-90">
            {new Date().toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </span>
          <nav className="flex shrink-0 items-center gap-4">
            {utility.map((link) => (
              <Link key={link.href} href={link.href} className="hover:opacity-100 opacity-90">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:py-4">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <StoreBrandLogo
            src={config.logoUrl}
            name={config.name}
            brandColor={brandColor}
            variant="header"
            className="h-10 w-10 md:h-12 md:w-12"
            monogramClassName="h-10 w-10 md:h-12 md:w-12"
          />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-[var(--foreground)] md:text-xl">
              {config.name}
            </p>
            {config.tagline ? (
              <p className="truncate text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--muted)] md:text-xs">
                {config.tagline}
              </p>
            ) : null}
          </div>
        </Link>

        <div className="hidden min-w-0 flex-1 items-center justify-end gap-2 md:flex lg:gap-3">
          <nav className="flex shrink-0 items-center gap-4 lg:gap-5">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'text-sm font-medium transition-colors',
                  activeNav === item.id
                    ? 'text-[var(--foreground)]'
                    : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                )}
                style={activeNav === item.id ? { color: navAccent } : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex min-w-0 max-w-[min(100%,36rem)] items-center gap-2">
            <StorefrontHeaderAuthLinks className="min-w-0 flex-1" />
            <StorefrontAccountNav brandColor={brandColor} className="shrink-0" />
          </div>
          <ThemeToggle className="shrink-0" />
          {cartOn && <CartButton brandColor={brandColor} onOpen={() => setCartOpen(true)} />}
        </div>

        <HouseMobileActions
          cartOn={cartOn}
          brandColor={brandColor}
          menuOpen={menuOpen}
          setMenuOpen={setMenuOpen}
          setCartOpen={setCartOpen}
        />
      </div>

      {menuOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--accent-soft)]',
                  activeNav === item.id && 'bg-[var(--accent-soft)] font-semibold'
                )}
                style={activeNav === item.id ? { color: navAccent } : undefined}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 space-y-3 border-t border-[var(--border)] pt-3">
              <StorefrontHeaderAuthLinks
                linkClassName="block rounded-lg px-3 py-2 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--accent-soft)]"
                onNavigate={() => setMenuOpen(false)}
              />
              <StorefrontAccountNav
                brandColor={brandColor}
                inline
                onNavigate={() => setMenuOpen(false)}
              />
              <div className="flex items-center gap-3">
              <ThemeToggle />
              {cartOn && (
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium"
                  onClick={() => {
                    setMenuOpen(false);
                    setCartOpen(true);
                  }}
                >
                  <ShoppingBag className="h-4 w-4" />
                  Cart
                </button>
              )}
              </div>
            </div>
          </nav>
        </div>
      )}

      {cartOn && (
        <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} brandColor={brandColor} />
      )}
    </header>
  );
}

function HouseMobileActions({
  cartOn,
  brandColor,
  menuOpen,
  setMenuOpen,
  setCartOpen,
}: {
  cartOn: boolean;
  brandColor: string;
  menuOpen: boolean;
  setMenuOpen: (v: boolean) => void;
  setCartOpen: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2 md:hidden">
      {cartOn && (
        <button
          type="button"
          aria-label="Open cart"
          className="rounded-lg p-2"
          onClick={() => setCartOpen(true)}
        >
          <ShoppingBag className="h-5 w-5" style={{ color: brandColor }} />
        </button>
      )}
      <button
        type="button"
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        className="rounded-lg p-2"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>
    </div>
  );
}