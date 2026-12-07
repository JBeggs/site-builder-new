import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { PolicyMarkdown } from '@/components/storefront/house/policy-markdown';
import { loadPolicyPage } from '@/lib/storefront/policy-page-guard';

export default async function ShippingPage() {
  const { body } = await loadPolicyPage('shipping');
  return (
    <StorefrontChildPage activeNav={false} mainClassName="mx-auto max-w-6xl px-4 py-10">
      <PolicyMarkdown body={body} />
    </StorefrontChildPage>
  );
}