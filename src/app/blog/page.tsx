import Link from 'next/link';
import { requireSiteConfig } from '@/components/storefront/with-storefront';
import { serverListPublishedArticles } from '@/lib/server/backend-server';
import { notFound } from 'next/navigation';

export default async function BlogPage() {
  const config = await requireSiteConfig();
  if (!config) notFound();
  const posts = (await serverListPublishedArticles(config.companyId)) ?? [];

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <header className="border-b px-4 py-4" style={{ borderColor: config.brandColor }}>
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link href="/" style={{ color: config.brandColor }}>
            ← Home
          </Link>
          <h1 className="text-xl font-semibold">{config.name} — Blog</h1>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
        {config.preferredLanguageLabel && (
          <p className="text-xs text-gray-500">Chat language: {config.preferredLanguageLabel}</p>
        )}
        {posts.length === 0 ? (
          <p className="text-gray-600">No posts yet.</p>
        ) : (
          posts.map((post) => (
            <article key={post.id} className="border-b pb-6">
              <h2 className="text-xl font-semibold">
                <Link href={`/blog/${post.slug}`} className="hover:underline">
                  {post.title}
                </Link>
              </h2>
              {post.excerpt && <p className="mt-2 text-gray-600">{post.excerpt}</p>}
            </article>
          ))
        )}
      </main>
    </div>
  );
}