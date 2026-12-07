'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, Mail, MapPin, Phone, ShoppingBag } from 'lucide-react';
import { CartButton, CartDrawer } from '@/components/cart/cart-drawer';
import { ContactForm } from '@/components/storefront/contact-form';
import { NewsletterSignup } from '@/components/storefront/newsletter-signup';
import {
  mergeCommerceSettings,
  mergeIntegrationsSettings,
} from '@/lib/site-config-commerce';
import { publicApi } from '@/lib/api';
import type { SiteConfig, StoreLayoutId } from '@/lib/site-config';
import type { Category, Product } from '@/lib/types';
import { AppImage } from '@/components/ui/app-image';
import { Card, CardContent } from '@/components/ui/card';
import { formatCurrency, cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { StorefrontAccountNav } from '@/components/storefront/storefront-account-nav';
import { loginUrlWithReturn } from '@/lib/auth-redirect';

const layoutStyles = {
  modern: {
    grid: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    card: 'rounded-2xl',
    image: 'rounded-xl',
  },
  classic: {
    grid: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    card: 'rounded-lg',
    image: 'rounded-t-lg',
  },
  minimal: {
    grid: 'grid-cols-1 sm:grid-cols-2',
    card: 'rounded-none border-0 border-b',
    image: 'rounded-none',
  },
  bold: {
    grid: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    card: 'rounded-3xl shadow-lg',
    image: 'rounded-2xl',
  },
};

type View = 'home' | 'shop' | 'about' | 'contact';

interface StorefrontShellProps {
  config: SiteConfig;
  view: View;
  /** Builder-only demo override for screenshots */
  demoSlug?: string;
}

export function StorefrontShell({ config, view, demoSlug }: StorefrontShellProps) {
  const layout = (config.layout in layoutStyles ? config.layout : 'modern') as StoreLayoutId;
  const styles = layoutStyles[layout];
  const brandColor = config.brandColor || '#3B82F6';
  const slug = demoSlug || config.companySlug;

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cartOpen, setCartOpen] = useState(false);
  const integrations = mergeIntegrationsSettings(config.integrations);
  const commerce = mergeCommerceSettings(config.commerce);

  useEffect(() => {
    if (!slug) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- no slug to load
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const [p, c] = await Promise.all([
          publicApi.getProducts(slug),
          publicApi.getCategories(slug),
        ]);
        setProducts(p);
        setCategories(c);
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  const productCategoryId = (p: Product) =>
    typeof p.category === 'string' ? p.category : p.category?.id;

  const filtered =
    view === 'shop' && selectedCategory
      ? products.filter((p) => productCategoryId(p) === selectedCategory)
      : products;

  const navLink = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      className={cn(
        'rounded-lg px-3 py-2 text-sm font-medium',
        active ? 'text-white' : 'text-white/80 hover:text-white'
      )}
      style={active ? { backgroundColor: `${brandColor}` } : undefined}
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
              {navLink('/', 'Home', view === 'home')}
              {navLink('/shop', 'Shop', view === 'shop')}
              {navLink('/about', 'About', view === 'about')}
              {navLink('/contact', 'Contact', view === 'contact')}
              {navLink('/blog', 'Blog', false)}
            </nav>
            <StorefrontAccountNav brandColor={brandColor} />
            <CartButton brandColor={brandColor} onOpen={() => setCartOpen(true)} />
            <div className="rounded-lg bg-white/15 p-0.5 backdrop-blur-sm">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} brandColor={brandColor} />

      <main className="mx-auto max-w-6xl px-4 py-10">
        {view === 'home' && (
          <section className="mb-12 text-center">
            <h1 className="text-3xl font-bold text-[var(--foreground)] sm:text-4xl">{config.name}</h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-[var(--muted)]">{config.description}</p>
            <Link
              href="/shop"
              className="mt-8 inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-white"
              style={{ backgroundColor: brandColor }}
            >
              <ShoppingBag className="h-4 w-4" />
              Browse products
            </Link>
          </section>
        )}

        {(view === 'home' || view === 'shop') && (
          <section>
            {view === 'shop' && categories.length > 0 && (
              <div className="mb-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className={cn(
                    'rounded-full px-3 py-1 text-sm',
                    !selectedCategory
                      ? 'text-white'
                      : 'bg-[var(--surface)] text-[var(--foreground)] border border-[var(--border)]'
                  )}
                  style={!selectedCategory ? { backgroundColor: brandColor } : undefined}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={cn(
                      'rounded-full px-3 py-1 text-sm',
                      selectedCategory === cat.id
                        ? 'text-white'
                        : 'bg-[var(--surface)] text-[var(--foreground)] border border-[var(--border)]'
                    )}
                    style={
                      selectedCategory === cat.id ? { backgroundColor: brandColor } : undefined
                    }
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            )}

            {loading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
              </div>
            ) : (
              <ProductGrid
                products={view === 'home' ? products.slice(0, 6) : filtered}
                styles={styles}
                brandColor={brandColor}
              />
            )}

            {view === 'home' && products.length > 6 && (
              <div className="mt-8 text-center">
                <Link href="/shop" className="text-sm font-medium" style={{ color: brandColor }}>
                  View all products →
                </Link>
              </div>
            )}
          </section>
        )}

        {view === 'about' && (
          <section className="prose mx-auto max-w-2xl">
            <h2 className="text-2xl font-bold text-gray-900">About {config.name}</h2>
            <p className="mt-4 text-gray-700 whitespace-pre-wrap">
              {config.about || config.description}
            </p>
          </section>
        )}

        {view === 'contact' && (
          <section className="mx-auto max-w-lg space-y-4">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-[var(--foreground)]">Contact us</h2>
            {config.contact.email && (
              <p className="flex items-center gap-2 text-gray-700">
                <Mail className="h-4 w-4" /> {config.contact.email}
              </p>
            )}
            {config.contact.phone && (
              <p className="flex items-center gap-2 text-gray-700">
                <Phone className="h-4 w-4" /> {config.contact.phone}
              </p>
            )}
            {config.contact.addressLine && (
              <p className="flex items-start gap-2 text-gray-700">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {config.contact.addressLine}
              </p>
            )}
            <ContactForm brandColor={brandColor} />
            {integrations.calcomUrl ? (
              <div className="pt-6">
                <h3 className="text-lg font-semibold text-[var(--foreground)]">Book a time</h3>
                <iframe
                  title="Book with Cal.com"
                  src={integrations.calcomUrl}
                  className="mt-3 h-[480px] w-full rounded-xl border border-[var(--border)]"
                />
              </div>
            ) : null}
          </section>
        )}
      </main>

      <footer className="mt-16 border-t border-[var(--border)] px-4 py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2 text-sm text-[var(--muted)]">
            <p>© {config.name}. Powered by 3Pillars.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/account/login" className="hover:text-[var(--foreground)]">
                Login
              </Link>
              <Link href="/account/signup" className="hover:text-[var(--foreground)]">
                Sign up
              </Link>
              <Link href="/account" className="hover:text-[var(--foreground)]">
                My account
              </Link>
              <Link
                href={loginUrlWithReturn('/dashboard')}
                className="text-xs text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                Owner login
              </Link>
            </div>
          </div>
          {commerce.paymentProviders.length > 0 && (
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

function BrandHeader({ config }: { config: SiteConfig }) {
  return (
    <div className="flex items-center gap-3">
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
    </div>
  );
}

function ProductGrid({
  products,
  styles,
  brandColor,
}: {
  products: Product[];
  styles: (typeof layoutStyles)['modern'];
  brandColor: string;
}) {
  if (products.length === 0) {
    return <p className="text-center text-gray-500">No products listed yet.</p>;
  }
  return (
    <div className={cn('grid gap-6', styles.grid)}>
      {products.map((product) => (
        <Link href={`/shop/${product.slug}`} key={product.id}>
        <Card className={cn('overflow-hidden', styles.card)}>
          <div className={cn('relative aspect-square bg-gray-100', styles.image)}>
            {product.image_thumbnail || product.image ? (
              <AppImage
                src={product.image_thumbnail || product.image}
                alt={product.name}
                fill
                className="object-cover"
              />
            ) : null}
          </div>
          <CardContent className="p-4">
            <h3 className="font-semibold text-gray-900">{product.name}</h3>
            <p className="mt-1 font-bold" style={{ color: brandColor }}>
              {formatCurrency(product.price)}
            </p>
          </CardContent>
        </Card>
        </Link>
      ))}
    </div>
  );
}
