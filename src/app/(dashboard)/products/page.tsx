'use client';

import { useAuth } from '@/lib/auth-context';
import { PageHeader } from '@/components/layout/page-header';
import { ProductsManager } from '@/components/products/products-manager';

export default function ProductsPage() {
  const { canManageCompany } = useAuth();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Products"
        description="Add, edit, and import products for your storefront."
      />
      <ProductsManager readOnly={!canManageCompany} />
    </div>
  );
}