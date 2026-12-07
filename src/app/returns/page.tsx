import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { PolicyMarkdown } from '@/components/storefront/house/policy-markdown';
import { loadPolicyPage } from '@/lib/storefront/policy-page-guard';

export default async function ReturnsPage() {
  const { body } = await loadPolicyPage('returns');
  return (
    <StorefrontChildPage activeNav={false} mainClassName="mx-auto max-w-6xl px-4 py-10">
      <PolicyMarkdown body={body} />
    </StorefrontChildPage>
  );
}