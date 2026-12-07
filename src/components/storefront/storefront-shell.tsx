'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, Mail, MapPin, Phone, ShoppingBag } from 'lucide-react';
import { StorefrontFrame } from '@/components/storefront/storefront-frame';
import { ContactForm } from '@/components/storefront/contact-form';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';
import { resolveIntegrationsForSite } from '@/lib/commerce/resolve-storefront';
import { publicApi } from '@/lib/api';
import type { SiteConfig, StoreLayoutId } from '@/lib/site-config';
import type { Category, Product } from '@/lib/types';
import { AppImage } from '@/components/ui/app-image';
import { Card, CardContent } from '@/components/ui/card';
import { formatCurrency, cn } from '@/lib/utils';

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
  grid: {
    grid: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
    card: 'rounded-xl',
    image: 'rounded-lg aspect-square',
  },
  story: {
    grid: 'grid-cols-1 sm:grid-cols-2',
    card: 'rounded-2xl border-l-4',
    image: 'rounded-xl',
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
  const integrations = resolveIntegrationsForSite(config);
  const contactFormOn = featureConsentAccepted(config, 'storefront_contact_form');
  const bookingsOn =
    featureConsentAccepted(config, 'calcom_bookings') && Boolean(integrations.calcomUrl);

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

  return (
    <StorefrontFrame config={config} activeNav={view}>
        {view === 'home' && (
          <section
            className={cn(
              'mb-12',
              layout === 'bold' || layout === 'story' ? 'text-left sm:max-w-3xl' : 'text-center'
            )}
          >
            <h1 className="text-3xl font-bold text-[var(--foreground)] sm:text-4xl">
              {config.pageContent?.home?.heading || config.name}
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-[var(--muted)]">
              {config.pageContent?.home?.intro || config.description}
            </p>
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
            {view === 'shop' && (
              <PageHero
                heading={config.pageContent?.shop?.heading || 'Shop'}
                intro={config.pageContent?.shop?.intro}
              />
            )}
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
            <PageHero
              heading={config.pageContent?.about?.heading || `About ${config.name}`}
              intro={config.pageContent?.about?.intro}
            />
            <p className="mt-4 text-gray-700 whitespace-pre-wrap dark:text-[var(--foreground)]">
              {config.about || config.description}
            </p>
          </section>
        )}

        {view === 'contact' && (
          <section className="mx-auto max-w-lg space-y-4">
            <PageHero
              heading={config.pageContent?.contact?.heading || 'Contact us'}
              intro={config.pageContent?.contact?.intro}
            />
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
            {contactFormOn && <ContactForm brandColor={brandColor} />}
            {bookingsOn ? (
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
    </StorefrontFrame>
  );
}

function PageHero({ heading, intro }: { heading: string; intro?: string }) {
  return (
    <div className="mb-8">
      <h2 className="text-2xl font-bold text-[var(--foreground)] sm:text-3xl">{heading}</h2>
      {intro ? <p className="mt-2 max-w-2xl text-[var(--muted)]">{intro}</p> : null}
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
