import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { OwnerPageClient } from './owner-page-client';

export default async function OwnerPage({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const config = await loadSiteConfigFromDisk();
  const demo = (await searchParams).demo === 'owner-editor';
  return (
    <OwnerPageClient
      config={config}
      language={config?.preferredLanguage || 'en'}
      demoEditor={demo}
    />
  );
}