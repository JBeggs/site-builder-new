import { generateStorefrontStaticPageMetadata } from '@/lib/seo/generate-storefront-page-metadata';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';

export async function generateMetadata() {
  return generateStorefrontStaticPageMetadata('shipping', '/shipping');
}
import { PolicyMarkdown } from '@/components/storefront/house/policy-markdown';
import { PolicyPageHero } from '@/components/storefront/house/policy-page-hero';
import { loadPolicyPage } from '@/lib/storefront/policy-page-guard';

export default async function ShippingPage() {
  const { body } = await loadPolicyPage('shipping');
  return (
    <StorefrontChildPage activeNav={false} mainClassName="mx-auto max-w-6xl px-4 py-10">
      <PolicyPageHero pageId="shipping" />
      <PolicyMarkdown body={body} />
    </StorefrontChildPage>
  );
}