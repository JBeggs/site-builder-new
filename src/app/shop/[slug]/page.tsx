import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requireSiteConfig } from '@/components/storefront/with-storefront';
import { fetchPublicProducts } from '@/lib/server/public-api';
import { AppImage } from '@/components/ui/app-image';
import { formatCurrency } from '@/lib/utils';
import { AddToCartButton } from '@/components/storefront/add-to-cart-button';
import Script from 'next/script';
import { productJsonLd } from '@/lib/seo/metadata';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const config = await requireSiteConfig();
  if (!config) notFound();
  const { slug } = await params;

  const products = await fetchPublicProducts(config.companySlug);
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const jsonLd = productJsonLd(product, config);

  return (
  <>
    <Script
      id="product-jsonld"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
    <div className="min-h-screen bg-[var(--background)]">
      <header className="border-b px-4 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link href="/shop" className="text-sm font-medium" style={{ color: config.brandColor }}>
            ← Back to shop
          </Link>
          <span className="font-semibold text-gray-900">{config.name}</span>
        </div>
      </header>
      <main className="mx-auto grid max-w-4xl gap-8 px-4 py-10 md:grid-cols-2">
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-gray-100">
          {product.image && (
            <AppImage src={product.image} alt={product.name} fill className="object-cover" />
          )}
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>
          <p className="mt-4 text-2xl font-semibold" style={{ color: config.brandColor }}>
            {formatCurrency(product.price)}
          </p>
          <p className="mt-6 text-gray-700 dark:text-[var(--muted)] whitespace-pre-wrap">{product.description}</p>
          <AddToCartButton product={product} brandColor={config.brandColor} />
        </div>
      </main>
    </div>
  </>
  );
}