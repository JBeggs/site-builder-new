import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';
import type { SiteConfig } from '@/lib/site-config';
import { buildAboutPageSections } from '@/lib/storefront/about-page-content';
import { StorefrontPageHero } from '@/components/storefront/house/storefront-page-hero';
import { AppImage } from '@/components/ui/app-image';
import { cn } from '@/lib/utils';

export function HouseAboutPage({ config }: { config: SiteConfig }) {
  const { hero, sections, featureImageUrl } = buildAboutPageSections(config);
  const brandColor = config.brandColor || '#3B82F6';

  return (
    <article className="mx-auto w-full max-w-3xl space-y-10 sm:space-y-12">
      <div className={cn(featureImageUrl ? 'grid gap-8 lg:grid-cols-[1fr_minmax(0,14rem)] lg:items-start' : '')}>
        <StorefrontPageHero config={config} hero={hero} variant="compact" className="mb-0" />
        {featureImageUrl ? (
          <div className="relative mx-auto aspect-square w-full max-w-[14rem] overflow-hidden rounded-2xl border border-[var(--border)] lg:mx-0 lg:mt-2">
            <AppImage
              src={featureImageUrl}
              alt=""
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 40vw, 14rem"
            />
          </div>
        ) : null}
      </div>

      {sections.map((section) => {
        if (section.id === 'story' || section.id === 'values') {
          return (
            <section key={section.id} aria-labelledby={`about-${section.id}-heading`} className="space-y-3">
              <h2
                id={`about-${section.id}-heading`}
                className="text-xl font-semibold tracking-tight text-[var(--foreground)] sm:text-2xl"
              >
                {section.title}
              </h2>
              <div className="whitespace-pre-wrap text-base leading-relaxed text-[var(--foreground)]">
                {section.body}
              </div>
            </section>
          );
        }

        return (
          <section
            key={section.id}
            aria-labelledby="about-visit-heading"
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
          >
            <h2 id="about-visit-heading" className="text-xl font-semibold text-[var(--foreground)] sm:text-2xl">
              {section.title}
            </h2>
            <ul className="mt-4 space-y-3 text-sm sm:text-base">
              {section.addressLine ? (
                <li className="flex gap-3 text-[var(--foreground)]">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[var(--muted)]" aria-hidden />
                  <span>{section.addressLine}</span>
                </li>
              ) : null}
              {section.hours ? (
                <li className="text-[var(--muted)]">
                  <span className="font-semibold text-[var(--foreground)]">Hours: </span>
                  {section.hours}
                </li>
              ) : null}
              {section.email ? (
                <li>
                  <a
                    href={`mailto:${section.email}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg text-[var(--foreground)] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                  >
                    <Mail className="h-5 w-5 shrink-0 text-[var(--muted)]" aria-hidden />
                    {section.email}
                  </a>
                </li>
              ) : null}
              {section.phone ? (
                <li>
                  <a
                    href={`tel:${section.phone.replace(/\s/g, '')}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg text-[var(--foreground)] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                  >
                    <Phone className="h-5 w-5 shrink-0 text-[var(--muted)]" aria-hidden />
                    {section.phone}
                  </a>
                </li>
              ) : null}
            </ul>
            {section.social.length > 0 ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {section.social.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                      style={{ borderColor: `${brandColor}33` }}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        );
      })}
    </article>
  );
}