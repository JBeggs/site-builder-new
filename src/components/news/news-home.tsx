import Link from 'next/link';
import { BreakingNewsBar } from './breaking-news-bar';
import type { NewsArticle } from '@/lib/news/article-types';
import type { SiteConfig } from '@/lib/site-config';
import { AppImage } from '@/components/ui/app-image';
import { NewsletterSignup } from '@/components/storefront/newsletter-signup';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';

function formatDate(iso?: string) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function NewsHomeView({
  config,
  articles,
  breakingHeadline,
}: {
  config: SiteConfig;
  articles: NewsArticle[];
  breakingHeadline?: string;
}) {
  const brandColor = config.brandColor || '#DC2626';
  const sorted = [...articles].sort(
    (a, b) => new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime()
  );
  const lead = sorted.find((a) => a.is_featured) || sorted[0];
  const latest = sorted.filter((a) => a.id !== lead?.id).slice(0, 8);
  const sections = config.news?.sections || [];
  const showNewsletter = featureConsentAccepted(config, 'newsletter_signup');

  return (
    <div className="space-y-10">
      <BreakingNewsBar
        headline={breakingHeadline || sorted.find((a) => a.is_breaking_news)?.title || ''}
        brandColor={brandColor}
        href={sorted.find((a) => a.is_breaking_news) ? `/articles/${sorted.find((a) => a.is_breaking_news)!.slug}` : undefined}
      />

      <div className="text-center">
        <p className="text-sm font-medium uppercase tracking-widest text-[var(--muted)]">Coverage</p>
        <p className="mt-1 text-lg">{config.news?.coverageAreas}</p>
      </div>

      {lead && (
        <Link href={`/articles/${lead.slug}`} className="group block overflow-hidden rounded-2xl border border-[var(--border)]">
          <div className="grid gap-0 md:grid-cols-2">
            {lead.hero_image_url && (
              <AppImage src={lead.hero_image_url} alt="" className="h-56 w-full object-cover md:h-full" width={800} height={500} />
            )}
            <div className="flex flex-col justify-center p-8">
              {lead.category && (
                <span className="text-xs font-semibold uppercase" style={{ color: lead.category.color || brandColor }}>
                  {lead.category.name}
                </span>
              )}
              <h2 className="mt-2 text-3xl font-bold group-hover:underline">{lead.title}</h2>
              <p className="mt-3 text-[var(--muted)]">{lead.excerpt}</p>
              <p className="mt-4 text-sm text-[var(--muted)]">
                {lead.author_name} · {formatDate(lead.published_at)}
              </p>
            </div>
          </div>
        </Link>
      )}

      <section>
        <h3 className="text-xl font-bold">Latest</h3>
        <ul className="mt-4 divide-y divide-[var(--border)]">
          {latest.map((a) => (
            <li key={a.id} className="py-4">
              <Link href={`/articles/${a.slug}`} className="font-medium hover:underline">
                {a.title}
              </Link>
              <p className="text-sm text-[var(--muted)]">
                {a.category?.name} · {formatDate(a.published_at)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {sections.length > 0 && (
        <section>
          <h3 className="text-xl font-bold">Sections</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {sections.map((s) => (
              <Link
                key={s.slug}
                href={`/category/${s.slug}`}
                className="rounded-full px-4 py-2 text-sm font-medium text-white"
                style={{ backgroundColor: s.color || brandColor }}
              >
                {s.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {showNewsletter ? <NewsletterSignup brandColor={brandColor} /> : null}
    </div>
  );
}