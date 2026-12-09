'use client';

import Link from 'next/link';
import { Package } from 'lucide-react';
import type { Category, Product } from '@/lib/types';
import { AppImage } from '@/components/ui/app-image';
import { formatCurrency, cn } from '@/lib/utils';
import { ManagerProductEditLink } from '@/components/storefront/manager-product-edit-link';
import { primaryProductListImage } from '@/lib/products/product-gallery-urls';

export type CategoryShelf = {
  name: string;
  slug: string;
  products: Product[];
};

function sortProducts(products: Product[]): Product[] {
  return [...products].sort((a, b) =>
    (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' })
  );
}

export function buildCategoryShelves(products: Product[], categories: Category[]): CategoryShelf[] {
  const byCat = new Map<string, Product[]>();
  for (const p of products) {
    const id = typeof p.category === 'string' ? p.category : p.category?.id;
    if (!id) continue;
    const list = byCat.get(id) || [];
    list.push(p);
    byCat.set(id, list);
  }
  const shelves: CategoryShelf[] = [];
  for (const cat of categories) {
    const prods = sortProducts(byCat.get(cat.id) || []).slice(0, 20);
    if (prods.length === 0) continue;
    shelves.push({
      name: cat.name,
      slug: cat.slug || cat.id,
      products: prods,
    });
  }
  return shelves.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

export function HouseCategoryShelves({
  shelves,
  brandColor,
}: {
  shelves: CategoryShelf[];
  brandColor: string;
}) {
  if (shelves.length === 0) {
    return (
      <section className="bg-[var(--background)] py-16">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <Package className="mx-auto mb-4 h-14 w-14 opacity-30" />
          <p className="font-medium text-[var(--foreground)]">Your product shelves will appear here</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
            Add categories and products in your dashboard — each category with at least one product
            shows as an A–Z shelf.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex rounded-lg px-6 py-3 text-sm font-semibold text-white"
            style={{ backgroundColor: brandColor }}
          >
            Browse products
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      {shelves.map((shelf, index) => (
        <section
          key={shelf.slug}
          className={cn('py-14', index % 2 === 0 ? 'bg-[var(--background)]' : 'bg-[var(--surface)]')}
        >
          <div className="mx-auto max-w-6xl px-4">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-[var(--foreground)] md:text-3xl">{shelf.name}</h2>
                <p className="mt-1 text-sm text-[var(--muted)]">Products in this category</p>
              </div>
              <Link
                href={`/shop?category=${encodeURIComponent(shelf.slug)}`}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium"
              >
                <Package className="h-4 w-4" />
                View all
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {shelf.products.map((product) => (
                <div key={product.id} className="relative">
                  <div className="absolute right-0 top-0 z-10">
                    <ManagerProductEditLink productId={product.id} />
                  </div>
                  <Link href={`/shop/${product.slug}`} className="group block">
                  <div className="media-placeholder relative aspect-square overflow-hidden rounded-xl">
                    {primaryProductListImage(product) ? (
                      <AppImage
                        src={primaryProductListImage(product)}
                        alt={product.name}
                        fill
                        className="object-cover transition group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[var(--muted)]">
                        Photo coming soon
                      </div>
                    )}
                  </div>
                  <p className="mt-2 truncate font-medium text-[var(--foreground)]">{product.name}</p>
                  <p className="text-sm font-semibold" style={{ color: brandColor }}>
                    {formatCurrency(product.price)}
                  </p>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}
    </>
  );
}