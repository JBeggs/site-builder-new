import { notFound } from 'next/navigation';
import { generateStorefrontArticleMetadata } from '@/lib/seo/generate-storefront-page-metadata';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return generateStorefrontArticleMetadata(slug, '/blog');
}
import Link from 'next/link';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const config = await loadSiteConfigFromDisk();
  if (!config) notFound();
  const { slug } = await params;

  const { serverListPublishedArticles } = await import('@/lib/server/backend-server');
  const posts = await serverListPublishedArticles(config.companyId, config.companySlug);
  const post = posts.find((p) => p.slug === slug) as
    | { title: string; content?: string; excerpt?: string }
    | undefined;
  if (!post) notFound();

  return (
    <StorefrontChildPage activeNav="blog" mainClassName="mx-auto max-w-3xl px-4 py-10">
      <Link href="/blog" className="text-sm font-medium" style={{ color: config.brandColor }}>
        ← Blog
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-[var(--foreground)]">{post.title}</h1>
      <div
        className="prose mt-8 max-w-none"
        dangerouslySetInnerHTML={{ __html: post.content || `<p>${post.excerpt || ''}</p>` }}
      />
    </StorefrontChildPage>
  );
}