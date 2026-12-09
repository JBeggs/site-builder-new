import { generateStorefrontStaticPageMetadata } from '@/lib/seo/generate-storefront-page-metadata';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';

export async function generateMetadata() {
  return generateStorefrontStaticPageMetadata('terms', '/terms');
}
import { PolicyMarkdown } from '@/components/storefront/house/policy-markdown';
import { loadPolicyPage } from '@/lib/storefront/policy-page-guard';

export default async function TermsPage() {
  const { body } = await loadPolicyPage('terms');
  return (
    <StorefrontChildPage activeNav={false} mainClassName="mx-auto max-w-6xl px-4 py-10">
      <PolicyMarkdown body={body} />
    </StorefrontChildPage>
  );
}