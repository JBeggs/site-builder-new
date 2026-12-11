'use client';

import type { Category, Product } from '@/lib/types';
import { ProductCard } from '@/components/storefront/product-card';
import {
  buildCategoryShelves,
  type CategoryShelf,
} from '@/components/storefront/house/house-category-shelves';
import { productGridColumnClass } from '@/lib/storefront/storefront-layout';

const LIST_IMAGE_CLASS =
  'aspect-[4/5] w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--accent-soft)]';

export function HouseShopCatalog({
  products,
  categories,
  brandColor,
  cartEnabled,
  groupByCategory,
}: {
  products: Product[];
  categories: Category[];
  brandColor: string;
  cartEnabled: boolean;
  groupByCategory: boolean;
}) {
  if (products.length === 0) {
    return (
      <p className="py-12 text-center text-[var(--muted)]">No products match your filters yet.</p>
    );
  }

  if (!groupByCategory) {
    return (
      <>
        <h2 className="sr-only">Product results</h2>
        <ShopFlatGrid products={products} brandColor={brandColor} cartEnabled={cartEnabled} />
      </>
    );
  }

  const shelves = buildCategoryShelves(products, categories);
  if (shelves.length <= 1) {
    return (
      <>
        <h2 className="sr-only">All products</h2>
        <ShopFlatGrid products={products} brandColor={brandColor} cartEnabled={cartEnabled} />
      </>
    );
  }

  return (
    <div className="space-y-12 sm:space-y-14">
      {shelves.map((shelf) => (
        <CategoryProductSection
          key={shelf.slug}
          shelf={shelf}
          brandColor={brandColor}
          cartEnabled={cartEnabled}
        />
      ))}
    </div>
  );
}

function CategoryProductSection({
  shelf,
  brandColor,
  cartEnabled,
}: {
  shelf: CategoryShelf;
  brandColor: string;
  cartEnabled: boolean;
}) {
  return (
    <section aria-labelledby={`shop-cat-${shelf.slug}`} className="min-w-0">
      <h2 id={`shop-cat-${shelf.slug}`} className="mb-4 text-xl font-semibold text-[var(--foreground)] sm:mb-5 sm:text-2xl">
        {shelf.name}
      </h2>
      <ShopFlatGrid products={shelf.products} brandColor={brandColor} cartEnabled={cartEnabled} />
    </section>
  );
}

function ShopFlatGrid({
  products,
  brandColor,
  cartEnabled,
}: {
  products: Product[];
  brandColor: string;
  cartEnabled: boolean;
}) {
  return (
    <ul className={productGridColumnClass(products.length)}>
      {products.map((product) => (
        <li key={product.id} className="min-w-0 list-none">
          <ProductCard
            product={product}
            brandColor={brandColor}
            cartEnabled={cartEnabled}
            className="h-full"
            imageClassName={LIST_IMAGE_CLASS}
          />
        </li>
      ))}
    </ul>
  );
}