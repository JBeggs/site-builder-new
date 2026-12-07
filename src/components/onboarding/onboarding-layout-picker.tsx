'use client';

import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  FOOTER_VARIANTS,
  HEADER_VARIANTS,
  HOMEPAGE_LAYOUTS,
} from '@/config/store-layout-catalog';
import type { FooterVariantId, HeaderVariantId, StoreLayoutId } from '@/lib/site-config';
import type { OnboardingState } from '@/lib/onboarding/types';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { cn } from '@/lib/utils';

export function OnboardingLayoutPicker({
  state,
  disabled,
  lang,
  onConfirm,
  onLivePreview,
}: {
  state: OnboardingState;
  disabled?: boolean;
  lang: string;
  onConfirm: (payload: {
    layout: StoreLayoutId;
    headerVariant: HeaderVariantId;
    footerVariant: FooterVariantId;
    message: string;
  }) => void;
  onLivePreview?: (payload: {
    layout: StoreLayoutId;
    headerVariant: HeaderVariantId;
    footerVariant: FooterVariantId;
  }) => void;
}) {
  const [layout, setLayout] = useState<StoreLayoutId>(state.layout || 'modern');
  const [headerVariant, setHeaderVariant] = useState<HeaderVariantId>(
    state.headerVariant || 'balanced'
  );
  const [footerVariant, setFooterVariant] = useState<FooterVariantId>(
    state.footerVariant || 'standard'
  );
  const brand = state.brandColor || '#4F46E5';

  useEffect(() => {
    setLayout(state.layout || 'modern');
    setHeaderVariant(state.headerVariant || 'balanced');
    setFooterVariant(state.footerVariant || 'standard');
  }, [state.layout, state.headerVariant, state.footerVariant]);

  useEffect(() => {
    onLivePreview?.({ layout, headerVariant, footerVariant });
  }, [layout, headerVariant, footerVariant, onLivePreview]);

  const confirm = () => {
    onConfirm({
      layout,
      headerVariant,
      footerVariant,
      message: `layout:${layout};header=${headerVariant};footer=${footerVariant}`,
    });
  };

  return (
    <div className="mx-4 mb-2 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
        {uiString(lang, 'layoutPickerTitle')}
      </p>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
        {HOMEPAGE_LAYOUTS.map((entry) => {
          const selected = layout === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              disabled={disabled}
              onClick={() => setLayout(entry.id)}
              className={cn(
                'relative rounded-lg border p-2 text-left transition hover:shadow-md',
                selected ? 'border-indigo-600 ring-2 ring-indigo-200' : 'border-[var(--border)]'
              )}
            >
              {selected && (
                <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white shadow">
                  <Check className="h-3 w-3" />
                </span>
              )}
              <LayoutThumb entryId={entry.id} brand={brand} preview={entry.preview} />
              <span className="mt-1 block text-[11px] font-semibold">{entry.label}</span>
              <span className="text-[10px] text-[var(--muted)] line-clamp-2">{entry.blurb}</span>
            </button>
          );
        })}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <VariantPick
          label={uiString(lang, 'layoutHeaderLabel')}
          value={headerVariant}
          options={HEADER_VARIANTS}
          disabled={disabled}
          onChange={(v) => setHeaderVariant(v as HeaderVariantId)}
        />
        <VariantPick
          label={uiString(lang, 'layoutFooterLabel')}
          value={footerVariant}
          options={FOOTER_VARIANTS}
          disabled={disabled}
          onChange={(v) => setFooterVariant(v as FooterVariantId)}
        />
      </div>
      <div className="flex justify-end">
        <button
          type="button"
          disabled={disabled}
          className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          onClick={confirm}
        >
          {uiString(lang, 'useThisLayout')}
        </button>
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
          <div className="rounded" style={{ backgroundColor: `${brand}55` }} />
        </div>
      ) : (
        <div
          className={cn(
            'mb-1 rounded',
            preview.hero === 'left' ? 'ml-0 mr-6' : 'mx-2',
            entryId === 'bold' ? 'h-6' : 'h-4'
          )}
          style={{ backgroundColor: `${brand}66` }}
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