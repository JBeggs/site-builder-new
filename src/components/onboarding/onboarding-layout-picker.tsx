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
import { OnboardingLayoutThumbnail } from '@/components/onboarding/onboarding-layout-thumbnail';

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
  const primary = state.brandColor || '#4F46E5';
  const accent = state.secondaryColor || '#818CF8';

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
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
        {HOMEPAGE_LAYOUTS.map((entry) => {
          const selected = layout === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              disabled={disabled}
              onClick={() => setLayout(entry.id)}
              className={cn(
                'relative flex min-h-[220px] flex-col rounded-xl border p-2.5 text-left transition hover:shadow-md',
                selected ? 'border-indigo-600 ring-2 ring-indigo-200 dark:ring-indigo-800' : 'border-[var(--border)]'
              )}
            >
              {selected && (
                <span className="absolute right-2 top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white shadow">
                  <Check className="h-3 w-3" />
                </span>
              )}
              <div className="mb-2 min-h-[132px] flex-[7]">
                <OnboardingLayoutThumbnail
                  layoutId={entry.id}
                  colors={{ primary, accent }}
                  className="h-full min-h-[132px]"
                />
              </div>
              <div className="flex flex-[3] flex-col justify-start gap-0.5 pr-1">
                <span className="text-xs font-semibold leading-tight text-[var(--foreground)]">
                  {entry.label}
                </span>
                <span className="text-[11px] leading-snug text-[var(--muted)]">{entry.blurb}</span>
              </div>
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