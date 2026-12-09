'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Loader2, Mail, MapPin, Phone } from 'lucide-react';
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
import { HouseHomeHero } from '@/components/storefront/house/house-home-hero';
import {
  HouseCategoryShelves,
  buildCategoryShelves,
} from '@/components/storefront/house/house-category-shelves';
import { HouseArticlesShelf, type HomeArticle } from '@/components/storefront/house/house-articles-shelf';
import { HouseCommunityBand } from '@/components/storefront/house/house-community-band';
import { articlesPromoEnabled, communityBandEnabled } from '@/lib/storefront/storefront-site';
import { ManagerProductEditLink } from '@/components/storefront/manager-product-edit-link';
import { primaryProductListImage } from '@/lib/products/product-gallery-urls';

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
  demoSlug?: string;
  homeArticles?: HomeArticle[];
  hasArticles?: boolean;
}

export function StorefrontShell({
  config,
  view,
  demoSlug,
  homeArticles = [],
  hasArticles = false,
}: StorefrontShellProps) {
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

  const shelves = useMemo(
    () => buildCategoryShelves(products, categories),
    [products, categories]
  );

  const productCategoryId = (p: Product) =>
    typeof p.category === 'string' ? p.category : p.category?.id;

  const filtered =
    view === 'shop' && selectedCategory
      ? products.filter((p) => productCategoryId(p) === selectedCategory)
      : products;

  const mainClass =
    view === 'home' ? 'flex-1 p-0' : 'mx-auto w-full max-w-6xl flex-1 px-4 py-10';

  return (
    <StorefrontFrame
      config={config}
      activeNav={view}
      mainClassName={mainClass}
      hasArticles={hasArticles}
    >
      {view === 'home' && (
        <>
          <HouseHomeHero config={config} />
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--muted)]" />
            </div>
          ) : (
            <HouseCategoryShelves shelves={shelves} brandColor={brandColor} />
          )}
          {articlesPromoEnabled(config) ? <HouseArticlesShelf articles={homeArticles} /> : null}
          {communityBandEnabled(config) ? <HouseCommunityBand config={config} /> : null}
        </>
      )}

      {(view === 'shop' || view === 'about' || view === 'contact') && (
        <>
          {view === 'shop' && (
            <section>
              <PageHero
                heading={config.pageContent?.shop?.heading || 'Products'}
                intro={config.pageContent?.shop?.intro}
              />
              {categories.length > 0 && (
                <div className="mb-6 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className={cn(
                      'rounded-full px-3 py-1 text-sm',
                      !selectedCategory
                        ? 'text-white'
                        : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]'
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
                          : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]'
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
                  <Loader2 className="h-8 w-8 animate-spin text-[var(--muted)]" />
                </div>
              ) : (
                <ProductGrid products={filtered} styles={styles} brandColor={brandColor} />
              )}
            </section>
          )}

          {view === 'about' && (
            <section className="prose mx-auto max-w-2xl dark:prose-invert">
              <PageHero
                heading={config.pageContent?.about?.heading || `About ${config.name}`}
                intro={config.pageContent?.about?.intro}
              />
              <p className="mt-4 whitespace-pre-wrap text-[var(--foreground)]">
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
                <p className="flex items-center gap-2 text-[var(--foreground)]">
                  <Mail className="h-4 w-4" /> {config.contact.email}
                </p>
              )}
              {config.contact.phone && (
                <p className="flex items-center gap-2 text-[var(--foreground)]">
                  <Phone className="h-4 w-4" /> {config.contact.phone}
                </p>
              )}
              {config.contact.addressLine && (
                <p className="flex items-start gap-2 text-[var(--foreground)]">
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
        </>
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
    return (
      <p className="text-center text-[var(--muted)]">
        Products will appear here once you add them in your dashboard.
      </p>
    );
  }
  return (
    <div className={cn('grid gap-6', styles.grid)}>
      {products.map((product) => (
        <div key={product.id} className="relative">
          <div className="absolute right-2 top-2 z-10">
            <ManagerProductEditLink productId={product.id} />
          </div>
          <Link href={`/shop/${product.slug}`}>
          <Card className={cn('overflow-hidden', styles.card)}>
            <div className={cn('media-placeholder relative aspect-square', styles.image)}>
              {primaryProductListImage(product) ? (
                <AppImage
                  src={primaryProductListImage(product)}
                  alt={product.name}
                  fill
                  className="object-cover"
                />
              ) : null}
            </div>
            <CardContent className="p-4">
              <h3 className="font-semibold text-[var(--foreground)]">{product.name}</h3>
              <p className="mt-1 font-bold" style={{ color: brandColor }}>
                {formatCurrency(product.price)}
              </p>
            </CardContent>
          </Card>
          </Link>
        </div>
      ))}
    </div>
  );
}