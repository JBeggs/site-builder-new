import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { serverListPublishedArticles } from '@/lib/server/news-backend';

export default async function AllArticlesPage() {
  const config = await loadSiteConfigFromDisk();
  if (!config || config.siteMode !== 'news') notFound();
  const articles = await serverListPublishedArticles(config.companyId);
  return (
    <StorefrontChildPage activeNav="articles">
      <h1 className="text-3xl font-bold">All stories</h1>
      <ul className="mt-6 divide-y divide-[var(--border)]">
        {articles.map((a) => (
          <li key={a.id} className="py-4">
            <Link href={`/articles/${a.slug}`} className="text-lg font-medium hover:underline">
              {a.title}
            </Link>
            <p className="text-sm text-[var(--muted)]">{a.excerpt}</p>
          </li>
        ))}
      </ul>
    </StorefrontChildPage>
  );
}