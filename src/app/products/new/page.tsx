import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { OwnerProductsPageClient } from '@/components/storefront/owner-products-page-client';

export default function StorefrontProductsNewPage() {
  return (
    <StorefrontChildPage activeNav="shop" mainClassName="mx-auto max-w-5xl px-4 py-6">
      <OwnerProductsPageClient initialTab="quick" />
    </StorefrontChildPage>
  );
}