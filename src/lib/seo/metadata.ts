import type { Metadata } from 'next';
import type { SiteConfig } from '@/lib/site-config';
import { mergeSeoSettings } from '@/lib/site-config-commerce';

export function siteMetadata(config: SiteConfig, overrides?: { title?: string; description?: string }): Metadata {
  const seo = mergeSeoSettings(config.seo);
  const title = overrides?.title || seo.siteTitle || config.name;
  const description =
    overrides?.description || seo.metaDescription || config.description?.slice(0, 160) || config.name;
  const ogImage = seo.ogImageUrl || config.logoUrl || undefined;

  return {
    title,
    description,
    robots: seo.noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description,
      siteName: config.name,
      images: ogImage ? [{ url: ogImage, alt: config.name }] : undefined,
      type: 'website',
    },
    twitter: seo.twitterHandle
      ? { card: 'summary_large_image', site: seo.twitterHandle }
      : undefined,
  };
}

export function productJsonLd(product: {
  name: string;
  description?: string;
  image?: string;
  price: string;
  slug: string;
  in_stock?: boolean;
}, config: SiteConfig) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com';
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.image ? [product.image] : undefined,
    sku: product.slug,
    offers: {
      '@type': 'Offer',
      url: `${origin}/shop/${product.slug}`,
      priceCurrency: 'ZAR',
      price: product.price,
      availability: product.in_stock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
    brand: {
      '@type': 'Brand',
      name: config.name,
    },
  };
}