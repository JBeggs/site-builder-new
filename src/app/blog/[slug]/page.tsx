import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requireSiteConfig } from '@/components/storefront/with-storefront';

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const config = await requireSiteConfig();
  if (!config) notFound();
  const { slug } = await params;

  const { serverListPublishedArticles } = await import('@/lib/server/backend-server');
  const posts = await serverListPublishedArticles(config.companyId);
  const post = posts.find((p) => p.slug === slug) as
    | { title: string; content?: string; excerpt?: string }
    | undefined;
  if (!post) notFound();

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <header className="border-b px-4 py-4">
        <div className="mx-auto max-w-3xl">
          <Link href="/blog" style={{ color: config.brandColor }}>
            ← Blog
          </Link>
          <h1 className="mt-4 text-3xl font-bold">{post.title}</h1>
        </div>
      </header>
      <main
        className="prose mx-auto max-w-3xl px-4 py-8"
        dangerouslySetInnerHTML={{ __html: post.content || `<p>${post.excerpt || ''}</p>` }}
      />
    </div>
  );
}