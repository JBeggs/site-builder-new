'use client';

import { Button } from '@/components/ui/button';

type Props = {
  title: string;
  images: string[];
  disabled?: boolean;
  onPick: (dataUrl: string) => void;
  onRegenerate: () => void;
};

export function OnboardingBrandImagePicker({
  title,
  images,
  disabled,
  onPick,
  onRegenerate,
}: Props) {
  if (!images.length) return null;
  return (
    <div className="space-y-3 border-t border-[var(--border)] px-4 py-3">
      <p className="text-sm font-medium">{title}</p>
      <div className="grid grid-cols-3 gap-2">
        {images.map((src, i) => (
          <button
            key={`${i}-${src.slice(0, 24)}`}
            type="button"
            disabled={disabled}
            className="relative aspect-square overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:ring-2 hover:ring-[var(--brand)]"
            onClick={() => onPick(src)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- data URLs */}
            <img src={src} alt={`Option ${i + 1}`} className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onRegenerate}>
        Regenerate options
      </Button>
    </div>
  );
}