'use client';

import { useState } from 'react';
import { AppImage } from '@/components/ui/app-image';
import { monogramFromName, trimBrandImageSrc } from '@/lib/storefront/storefront-site';
import { cn } from '@/lib/utils';

export function StoreBrandLogo({
  src,
  name,
  brandColor,
  className,
  monogramClassName,
  width = 48,
  height = 48,
  variant = 'header',
}: {
  src?: string | null;
  name: string;
  brandColor?: string;
  className?: string;
  monogramClassName?: string;
  width?: number;
  height?: number;
  variant?: 'header' | 'footer';
}) {
  const [failed, setFailed] = useState(false);
  const resolved = trimBrandImageSrc(src);
  const monogram = monogramFromName(name);
  const showMonogram = !resolved || failed;

  if (showMonogram) {
    return (
      <div
        className={cn(
          'flex shrink-0 items-center justify-center rounded-md text-sm font-bold',
          variant === 'header'
            ? 'text-white'
            : 'bg-[var(--surface)]/20 text-white',
          monogramClassName,
          className
        )}
        style={variant === 'header' && brandColor ? { backgroundColor: brandColor } : undefined}
        aria-hidden
      >
        {monogram}
      </div>
    );
  }

  return (
    <AppImage
      src={resolved}
      alt=""
      width={width}
      height={height}
      className={cn('shrink-0 rounded-md object-cover', className)}
      onError={() => setFailed(true)}
    />
  );
}