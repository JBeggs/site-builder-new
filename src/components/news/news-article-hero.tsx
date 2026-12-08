'use client';

import { useState } from 'react';
import { AppImage } from '@/components/ui/app-image';

export function NewsArticleHero({
  src,
  title,
  brandColor,
}: {
  src?: string;
  title: string;
  brandColor: string;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src?.trim()) && !failed;
  if (showImage) {
    return (
      <AppImage
        src={src!}
        alt=""
        width={1200}
        height={630}
        className="mt-6 w-full rounded-xl object-cover"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <div
      className="mt-6 flex min-h-[12rem] items-end rounded-xl p-6 text-white md:min-h-[16rem]"
      style={{
        background: `linear-gradient(135deg, ${brandColor} 0%, ${brandColor}cc 45%, #1f2937 100%)`,
      }}
      aria-hidden
    >
      <span className="text-lg font-semibold opacity-90 line-clamp-3">{title}</span>
    </div>
  );
}