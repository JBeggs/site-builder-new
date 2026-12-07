'use client';

import Image from 'next/image';
import { cn } from '@/lib/utils';

interface AppImageProps {
  src: string;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  fill?: boolean;
  sizes?: string;
  onError?: () => void;
}

export function AppImage({
  src,
  alt,
  className,
  width = 96,
  height = 96,
  fill,
  sizes,
  onError,
}: AppImageProps) {
  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        sizes={sizes ?? '100vw'}
        className={cn('object-cover', className)}
        onError={onError}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      unoptimized
      className={className}
      onError={onError}
    />
  );
}