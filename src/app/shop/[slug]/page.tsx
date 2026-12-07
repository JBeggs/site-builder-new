import { notFound } from 'next/navigation';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { fetchPublicProducts } from '@/lib/server/public-api';
import { AppImage } from '@/components/ui/app-image';
import { formatCurrency } from '@/lib/utils';
import { ProductPurchaseCta } from '@/components/storefront/product-purchase-cta';
import { mergeCommerceSettings } from '@/lib/site-config-commerce';
import { commerceSettingsForBillingPlan } from '@/lib/commerce/plan-commerce';
import type { AiPlanId } from '@/config/ai-allowances';
import Script from 'next/script';
import { productJsonLd } from '@/lib/seo/metadata';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';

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
  const planId = (config.billingPlanId || 'free') as AiPlanId;
  const commerce = commerceSettingsForBillingPlan(planId, mergeCommerceSettings(config.commerce));

  return (
    <>
      <Script
        id="product-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <StorefrontChildPage activeNav="shop" mainClassName="mx-auto max-w-4xl px-4 py-10">
        <div className="grid gap-8 md:grid-cols-2">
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
            <p className="mt-6 whitespace-pre-wrap text-gray-700 dark:text-[var(--muted)]">
              {product.description}
            </p>
            <ProductPurchaseCta
              product={product}
              brandColor={config.brandColor}
              onlineCheckoutEnabled={commerce.onlineCheckoutEnabled}
              contactPhone={config.contact.phone}
              contactEmail={config.contact.email}
            />
          </div>
        </div>
      </StorefrontChildPage>
    </>
  );
}