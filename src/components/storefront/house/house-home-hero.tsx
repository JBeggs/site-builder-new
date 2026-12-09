'use client';

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import type { SiteConfig } from '@/lib/site-config';
import { aboutPageEnabled } from '@/lib/storefront/storefront-site';
import { HouseHeroBackdrop } from '@/components/storefront/house/house-hero-backdrop';

export function HouseHomeHero({ config }: { config: SiteConfig }) {
  const brandColor = config.brandColor || '#3B82F6';
  const heading = config.pageContent?.home?.heading || config.name;
  const intro =
    config.pageContent?.home?.intro || config.description || 'Welcome to our shop.';
  const tagline = config.tagline;
  const showStory = aboutPageEnabled(config);

  return (
    <section className="relative flex min-h-[24rem] flex-col justify-center overflow-hidden sm:min-h-[28rem] md:min-h-[32rem]">
      <HouseHeroBackdrop config={config} />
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
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--surface)] px-6 py-3 text-sm font-semibold text-[var(--foreground)] shadow-md hover:bg-[var(--accent-soft)]"
            >
              <ShoppingBag className="h-4 w-4" />
              Shop the Collection
            </Link>
            {showStory ? (
              <Link
                href="/about"
                className="inline-flex items-center rounded-lg border border-white/70 bg-[var(--surface)]/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm"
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