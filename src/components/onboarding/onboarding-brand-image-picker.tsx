'use client';

import { Button } from '@/components/ui/button';
import { wizardFocusRingClass } from '@/lib/onboarding/wizard-selectable-option';
import { cn } from '@/lib/utils';
import { resolveBrandPreviewMemoryUrl } from '@/lib/onboarding/brand-image-preview-memory';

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
    <div
      data-testid="onboarding-brand-image-picker"
      className="space-y-3 border-t border-[var(--border)] px-4 py-3"
    >
      <p className="text-sm font-medium">{title}</p>
      <div className="grid grid-cols-3 gap-2">
        {images.map((src, i) => {
          const resolved = resolveBrandPreviewMemoryUrl(src);
          return (
          <button
            key={`${i}-${src.slice(0, 24)}`}
            type="button"
            disabled={disabled}
            className={cn(
              'relative aspect-square min-h-11 cursor-pointer overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] transition hover:border-[var(--accent)] hover:shadow-md',
              wizardFocusRingClass
            )}
            onClick={() => onPick(resolved)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- data URLs / memory refs */}
            <img
              src={resolved}
              alt={`Option ${i + 1}`}
              className="h-full w-full object-cover"
              onError={(e) => {
                const el = e.currentTarget;
                console.error('[brand-image] picker_preview_load_failed', {
                  option: i + 1,
                  srcPrefix: resolved.slice(0, 48),
                  isMemoryRef: resolved.startsWith('brand-preview-mem:'),
                  isDataUrl: resolved.startsWith('data:'),
                });
                el.alt = `Option ${i + 1} (failed to load)`;
              }}
            />
          </button>
          );
        })}
      </div>
      <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onRegenerate}>
        Regenerate options
      </Button>
    </div>
  );
}