import Link from 'next/link';
import { generateStorefrontStaticPageMetadata } from '@/lib/seo/generate-storefront-page-metadata';

export async function generateMetadata() {
  return generateStorefrontStaticPageMetadata('blog', '/blog');
}
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { serverListPublishedArticles } from '@/lib/server/backend-server';
import { notFound } from 'next/navigation';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { articlesPromoEnabled } from '@/lib/storefront/storefront-site';
import { PolicyPageHero } from '@/components/storefront/house/policy-page-hero';

export default async function BlogPage() {
  const config = await loadSiteConfigFromDisk();
  if (!config || !articlesPromoEnabled(config)) notFound();
  const posts = (await serverListPublishedArticles(config.companyId, config.companySlug)) ?? [];

  return (
    <StorefrontChildPage activeNav="blog" mainClassName="mx-auto max-w-3xl px-4 py-10">
      <PolicyPageHero pageId="blog" />
      {config.preferredLanguageLabel && (
        <p className="mb-4 text-xs text-[var(--muted)]">
          Chat language: {config.preferredLanguageLabel}
        </p>
      )}
      {posts.length === 0 ? (
        <p className="text-[var(--muted)]">No posts yet.</p>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => (
            <article key={post.id} className="border-b border-[var(--border)] pb-6">
              <h2 className="text-xl font-semibold">
                <Link href={`/blog/${post.slug}`} className="hover:underline">
                  {post.title}
                </Link>
              </h2>
              {post.excerpt && <p className="mt-2 text-[var(--muted)]">{post.excerpt}</p>}
            </article>
          ))}
        </div>
      )}
    </StorefrontChildPage>
  );
}