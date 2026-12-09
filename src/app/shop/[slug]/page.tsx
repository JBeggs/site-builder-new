import { notFound } from 'next/navigation';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { fetchPublicProducts } from '@/lib/server/public-api';
import { formatCurrency } from '@/lib/utils';
import { ProductPurchaseCta } from '@/components/storefront/product-purchase-cta';
import { ManagerProductEditLink } from '@/components/storefront/manager-product-edit-link';
import { ProductGallery } from '@/components/storefront/house/product-gallery';
import Link from 'next/link';
import { resolveCommerceForSite } from '@/lib/commerce/resolve-storefront';
import { storefrontCartEnabled } from '@/lib/store/storefront-cart-policy';
import Script from 'next/script';
import { productJsonLd } from '@/lib/seo/metadata';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { productGalleryImageUrls } from '@/lib/products/product-gallery-urls';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { generateStorefrontProductMetadata } = await import(
    '@/lib/seo/generate-storefront-page-metadata'
  );
  return generateStorefrontProductMetadata(slug);
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const config = await loadSiteConfigFromDisk();
  if (!config) notFound();
  const { slug } = await params;

  const products = await fetchPublicProducts(config.companySlug);
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const jsonLd = productJsonLd(product, config);
  const commerce = resolveCommerceForSite(config);
  const cartEnabled = storefrontCartEnabled(commerce);

  return (
    <>
      <Script
        id="product-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <StorefrontChildPage activeNav="shop" mainClassName="mx-auto max-w-5xl px-4 py-10">
        <nav className="mb-6 text-sm text-[var(--muted)]" aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="hover:text-[var(--foreground)]">
                Home
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href="/shop" className="hover:text-[var(--foreground)]">
                Products
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li className="text-[var(--foreground)]">{product.name}</li>
          </ol>
        </nav>
        <div className="grid gap-8 md:grid-cols-2">
          <ProductGallery
            images={productGalleryImageUrls(product)}
            name={product.name}
            brandColor={config.brandColor}
          />
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="text-3xl font-bold text-[var(--foreground)]">{product.name}</h1>
              <ManagerProductEditLink productId={product.id} />
            </div>
            <p className="mt-4 text-2xl font-semibold" style={{ color: config.brandColor }}>
              {formatCurrency(product.price)}
            </p>
            <p className="mt-6 whitespace-pre-wrap text-[var(--foreground)] dark:text-[var(--muted)]">
              {product.description}
            </p>
            <ProductPurchaseCta
              product={product}
              brandColor={config.brandColor}
              cartEnabled={cartEnabled}
            />
          </div>
        </div>
      </StorefrontChildPage>
    </>
  );
}