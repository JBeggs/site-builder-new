import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { serverListPublishedArticles } from '@/lib/server/news-backend';

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const config = await loadSiteConfigFromDisk();
  if (!config || config.siteMode !== 'news') notFound();
  const { slug } = await params;
  const section = config.news?.sections.find((s) => s.slug === slug);
  if (!section) notFound();
  const articles = (await serverListPublishedArticles(config.companyId)).filter(
    (a) => a.category?.slug === slug
  );
  return (
    <StorefrontChildPage activeNav="articles">
      <h1 className="text-3xl font-bold">{section.name}</h1>
      <ul className="mt-6 space-y-4">
        {articles.map((a) => (
          <li key={a.id}>
            <Link href={`/articles/${a.slug}`} className="font-medium hover:underline">
              {a.title}
            </Link>
          </li>
        ))}
      </ul>
    </StorefrontChildPage>
  );
}