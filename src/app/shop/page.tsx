import { StorefrontPage } from '@/components/storefront/with-storefront';
import { generateStorefrontStaticPageMetadata } from '@/lib/seo/generate-storefront-page-metadata';

export async function generateMetadata() {
  return generateStorefrontStaticPageMetadata('shop', '/shop');
}

export default function ShopPage() {
  return <StorefrontPage view="shop" />;
}