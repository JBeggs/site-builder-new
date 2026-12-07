'use client';

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import type { SiteConfig } from '@/lib/site-config';
import { AppImage } from '@/components/ui/app-image';
import { aboutPageEnabled } from '@/lib/storefront/storefront-site';

export function HouseHomeHero({ config }: { config: SiteConfig }) {
  const brandColor = config.brandColor || '#3B82F6';
  const secondary = config.secondaryColor || brandColor;
  const heroSrc =
    config.heroImageUrl ||
    config.seo?.ogImageUrl ||
    `https://placehold.co/1600x900/png?text=${encodeURIComponent(config.name)}`;
  const heading = config.pageContent?.home?.heading || config.name;
  const intro =
    config.pageContent?.home?.intro || config.description || 'Welcome to our shop.';
  const tagline = config.tagline;
  const showStory = aboutPageEnabled(config);

  return (
    <section className="relative flex min-h-[24rem] flex-col justify-center overflow-hidden sm:min-h-[28rem] md:min-h-[32rem]">
      <div className="absolute inset-0">
        <AppImage src={heroSrc} alt="" fill className="object-cover" sizes="100vw" />
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(105deg, ${brandColor}ee 0%, ${secondary}88 55%, rgba(0,0,0,0.45) 100%)`,
          }}
          aria-hidden
        />
      </div>
      <div className="relative mx-auto w-full max-w-6xl px-4 py-16 text-white md:py-24">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-bold md:text-5xl lg:text-6xl">{heading}</h1>
          {tagline ? (
            <p className="mt-4 text-sm uppercase tracking-[0.25em] text-white/85 md:text-base">
              {tagline}
            </p>
          ) : null}
          <p className="mt-6 max-w-xl text-lg text-white/90 md:text-xl">{intro}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-[var(--foreground)] shadow-md"
            >
              <ShoppingBag className="h-4 w-4" />
              Shop the Collection
            </Link>
            {showStory ? (
              <Link
                href="/about"
                className="inline-flex items-center rounded-lg border border-white/70 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm"
              >
                Our Story
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}