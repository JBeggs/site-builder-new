'use client';

import {
  FOOTER_VARIANTS,
  HEADER_VARIANTS,
  HOMEPAGE_LAYOUTS,
} from '@/config/store-layout-catalog';
import type { FooterVariantId, HeaderVariantId, StoreLayoutId } from '@/lib/site-config';
import type { OnboardingState } from '@/lib/onboarding/types';
import { cn } from '@/lib/utils';

export function OnboardingLayoutPicker({
  state,
  disabled,
  onApply,
}: {
  state: OnboardingState;
  disabled?: boolean;
  onApply: (payload: {
    layout: StoreLayoutId;
    headerVariant: HeaderVariantId;
    footerVariant: FooterVariantId;
    message: string;
  }) => void;
}) {
  const layout = state.layout || 'modern';
  const headerVariant = state.headerVariant || 'balanced';
  const footerVariant = state.footerVariant || 'standard';
  const brand = state.brandColor || '#4F46E5';

  const apply = (
    nextLayout: StoreLayoutId,
    nextHeader: HeaderVariantId,
    nextFooter: FooterVariantId
  ) => {
    onApply({
      layout: nextLayout,
      headerVariant: nextHeader,
      footerVariant: nextFooter,
      message: `layout:${nextLayout};header=${nextHeader};footer=${nextFooter}`,
    });
  };

  return (
    <div className="mx-4 mb-2 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
        Homepage layout
      </p>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
        {HOMEPAGE_LAYOUTS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            disabled={disabled}
            onClick={() => apply(entry.id, headerVariant, footerVariant)}
            className={cn(
              'rounded-lg border p-2 text-left transition hover:shadow-md',
              layout === entry.id ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-[var(--border)]'
            )}
          >
            <LayoutThumb entryId={entry.id} brand={brand} preview={entry.preview} />
            <span className="mt-1 block text-[11px] font-semibold">{entry.label}</span>
            <span className="text-[10px] text-[var(--muted)] line-clamp-2">{entry.blurb}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <VariantPick
          label="Header"
          value={headerVariant}
          options={HEADER_VARIANTS}
          disabled={disabled}
          onChange={(v) => apply(layout, v as HeaderVariantId, footerVariant)}
        />
        <VariantPick
          label="Footer"
          value={footerVariant}
          options={FOOTER_VARIANTS}
          disabled={disabled}
          onChange={(v) => apply(layout, headerVariant, v as FooterVariantId)}
        />
      </div>
    </div>
  );
}

function VariantPick({
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  options: { id: string; label: string }[];
  disabled?: boolean;
  onChange: (id: string) => void;
}) {
  return (
    <div>
      <p className="mb-1 text-xs text-[var(--muted)]">{label}</p>
      <div className="flex flex-wrap gap-1">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(o.id)}
            className={cn(
              'rounded-full px-2.5 py-1 text-[11px] border',
              value === o.id
                ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:bg-indigo-950/50'
                : 'border-[var(--border)]'
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function LayoutThumb({
  entryId,
  brand,
  preview,
}: {
  entryId: StoreLayoutId;
  brand: string;
  preview: { hero: string; density: string; cardRadius: string };
}) {
  return (
    <div className="aspect-[4/3] overflow-hidden rounded-md border border-[var(--border)] bg-[var(--background)] p-2">
      <div className="mb-1 flex gap-1">
        <div className="h-1.5 flex-1 rounded" style={{ backgroundColor: brand }} />
      </div>
      {preview.hero === 'split' ? (
        <div className="grid h-10 grid-cols-2 gap-1">
          <div className="rounded bg-[var(--muted)]/20" />
          <div className="rounded" style={{ backgroundColor: brand + '55' }} />
        </div>
      ) : (
        <div
          className={cn(
            'mb-1 rounded',
            preview.hero === 'left' ? 'ml-0 mr-6' : 'mx-2',
            entryId === 'bold' ? 'h-6' : 'h-4'
          )}
          style={{ backgroundColor: brand + '66' }}
        />
      )}
      <div
        className={cn(
          'grid gap-0.5',
          preview.density === 'dense' ? 'grid-cols-4' : preview.density === 'airy' ? 'grid-cols-2' : 'grid-cols-3'
        )}
      >
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={cn('h-3 bg-[var(--muted)]/25', preview.cardRadius)} />
        ))}
      </div>
    </div>
  );
}