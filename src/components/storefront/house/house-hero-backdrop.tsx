'use client';

import { useState } from 'react';
import type { SiteConfig } from '@/lib/site-config';
import { AppImage } from '@/components/ui/app-image';
import {
  houseHeroFallbackGradient,
  houseHeroOverlayGradient,
  pickHeroImageSrc,
} from '@/lib/storefront/storefront-site';

export function HouseHeroBackdrop({
  config,
  imageUrl,
}: {
  config: Pick<SiteConfig, 'heroImageUrl' | 'seo' | 'brandColor' | 'secondaryColor'>;
  imageUrl?: string;
}) {
  const brandColor = config.brandColor || '#3B82F6';
  const secondary = config.secondaryColor || brandColor;
  const heroSrc = imageUrl?.trim() || pickHeroImageSrc(config);
  const [failed, setFailed] = useState(false);
  const showPhoto = Boolean(heroSrc) && !failed;

  return (
    <div className="absolute inset-0">
      {showPhoto ? (
        <AppImage
          src={heroSrc!}
          alt=""
          fill
          className="object-cover"
          sizes="100vw"
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{ background: houseHeroFallbackGradient(brandColor, secondary) }}
          aria-hidden
        />
      )}
      <div
        className="absolute inset-0"
        style={{ background: houseHeroOverlayGradient(brandColor, secondary) }}
        aria-hidden
      />
    </div>
  );
}