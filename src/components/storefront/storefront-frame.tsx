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
import { HouseHeader } from '@/components/storefront/house/house-header';
import { HouseFooter } from '@/components/storefront/house/house-footer';
import { HouseCookieBanner } from '@/components/storefront/house/house-cookie-banner';
import {
  cookieNoticeEnabled,
  policyPageEnabled,
} from '@/lib/storefront/storefront-site';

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
  /** When true, commerce header shows Articles nav link. */
  hasArticles?: boolean;
}

export function StorefrontFrame({
  config,
  activeNav = false,
  children,
  mainClassName = 'mx-auto max-w-6xl px-4 py-10',
  hasArticles = false,
}: StorefrontFrameProps) {
  const isNews = config.siteMode === 'news';
  if (!isNews) {
    return (
      <div className="flex min-h-screen flex-col bg-[var(--background)]">
        <HouseHeader config={config} activeNav={activeNav} hasArticles={hasArticles} />
        <main className={mainClassName}>{children}</main>
        <HouseFooter config={config} />
        {cookieNoticeEnabled(config) ? (
          <HouseCookieBanner showPrivacyLink={policyPageEnabled(config, 'privacy')} />
        ) : null}
      </div>
    );
  }

  return (
    <LegacyNewsStorefrontFrame
      config={config}
      activeNav={activeNav}
      mainClassName={mainClassName}
    >
      {children}
    </LegacyNewsStorefrontFrame>
  );
}

function LegacyNewsStorefrontFrame({
  config,
  activeNav = false,
  children,
  mainClassName,
}: StorefrontFrameProps) {
  const brandColor = config.brandColor || '#3B82F6';
  const footerVariant = config.footerVariant || 'standard';
  const [cartOpen, setCartOpen] = useState(false);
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

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header style={{ backgroundColor: brandColor }}>
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <BrandHeader config={config} />
          <div className="flex flex-wrap items-center gap-3">
            <nav className="flex flex-wrap gap-2">
              {navLink('/', 'Home', activeNav === 'home')}
              {navLink('/articles', 'All stories', activeNav === 'articles')}
              {navLink('/search', 'Search', activeNav === 'search')}
              {navLink('/about', 'About', activeNav === 'about')}
              {navLink('/contact', 'Contact', activeNav === 'contact')}
            </nav>
            <StorefrontAccountNav brandColor={brandColor} />
            <div className="rounded-lg bg-white/15 p-0.5 backdrop-blur-sm">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      <main className={mainClassName}>{children}</main>

      <footer className="mt-16 border-t border-[var(--border)] px-4 py-10">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2 text-sm text-[var(--muted)]">
              <p>© {config.name}.</p>
              <StorefrontBuiltInFooterAuth />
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

function BrandHeader({ config }: { config: SiteConfig }) {
  return (
    <Link href="/" className="flex items-center gap-3">
      {config.logoUrl ? (
        <AppImage
          src={config.logoUrl}
          alt={config.name}
          width={48}
          height={48}
          className="h-12 w-12 rounded-full bg-white object-cover"
        />
      ) : (
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 font-bold text-white">
          {config.name.charAt(0)}
        </div>
      )}
      <span className="text-xl font-semibold text-white">{config.name}</span>
    </Link>
  );
}