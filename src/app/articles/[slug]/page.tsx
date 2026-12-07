import { notFound } from 'next/navigation';
import Link from 'next/link';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { serverGetPublishedArticleBySlug } from '@/lib/server/news-backend';
import { ArticleShareRow } from '@/components/news/article-share-row';
import { newsArticleJsonLd } from '@/lib/news/news-seo';
import { AppImage } from '@/components/ui/app-image';

export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const config = await loadSiteConfigFromDisk();
  if (!config || config.siteMode !== 'news') notFound();
  const { slug } = await params;
  const article = await serverGetPublishedArticleBySlug(config.companyId, slug);
  if (!article) notFound();

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com';
  const articleUrl = `${siteUrl}/articles/${article.slug}`;
  const jsonLd = newsArticleJsonLd(article, config, siteUrl);

  return (
    <StorefrontChildPage activeNav="articles" mainClassName="mx-auto max-w-3xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Link href="/" className="text-sm font-medium" style={{ color: config.brandColor }}>
        ← Home
      </Link>
      {article.category && (
        <Link
          href={`/category/${article.category.slug}`}
          className="mt-4 block text-sm font-semibold uppercase"
          style={{ color: article.category.color || config.brandColor }}
        >
          {article.category.name}
        </Link>
      )}
      <h1 className="mt-2 text-4xl font-bold text-[var(--foreground)]">{article.title}</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        <Link href={`/author/${article.author_slug || 'editor'}`} className="hover:underline">
          {article.author_name}
        </Link>
        {' · '}
        {article.published_at
          ? new Date(article.published_at).toLocaleDateString('en-ZA', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })
          : ''}
      </p>
      {article.tags && article.tags.length > 0 && (
        <p className="mt-2 text-sm text-[var(--muted)]">Tags: {article.tags.join(', ')}</p>
      )}
      {article.hero_image_url && (
        <AppImage
          src={article.hero_image_url}
          alt=""
          className="mt-6 w-full rounded-xl object-cover"
          width={1200}
          height={630}
        />
      )}
      <div
        className="prose mt-8 max-w-none"
        dangerouslySetInnerHTML={{ __html: article.content }}
      />
      <ArticleShareRow title={article.title} url={articleUrl} />
    </StorefrontChildPage>
  );
}