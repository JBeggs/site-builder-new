'use client';

import { useEffect, useMemo, useState } from 'react';
import { BRAND_PALETTES } from '@/config/brand-palettes';
import { contrastPassesAaBody, contrastRatio } from '@/lib/color/contrast';
import { extractPaletteFromDataUrl } from '@/lib/color/extract-logo-palette';
import type { OnboardingState } from '@/lib/onboarding/types';
import { cn } from '@/lib/utils';

export function OnboardingColorPicker({
  state,
  disabled,
  onApply,
}: {
  state: OnboardingState;
  disabled?: boolean;
  onApply: (payload: {
    primary: string;
    accent: string;
    paletteId?: string;
    message: string;
  }) => void;
}) {
  const [primary, setPrimary] = useState(state.brandColor || '#4F46E5');
  const [accent, setAccent] = useState(state.secondaryColor || '#818CF8');
  const [logoPalette, setLogoPalette] = useState<string[]>([]);

  useEffect(() => {
    if (!state.logoDataUrl) {
      setLogoPalette([]);
      return;
    }
    void extractPaletteFromDataUrl(state.logoDataUrl).then(setLogoPalette);
  }, [state.logoDataUrl]);

  const contrastOk = useMemo(
    () => contrastPassesAaBody('#FFFFFF', primary),
    [primary]
  );
  const ratio = contrastRatio('#FFFFFF', primary);

  return (
    <div className="mx-4 mb-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
        Brand colours
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {BRAND_PALETTES.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={disabled}
            onClick={() => {
              setPrimary(p.primary);
              setAccent(p.accent);
              onApply({
                primary: p.primary,
                accent: p.accent,
                paletteId: p.id,
                message: `palette:${p.id}`,
              });
            }}
            className={cn(
              'flex flex-col overflow-hidden rounded-lg border text-left transition hover:shadow-md',
              state.selectedPaletteId === p.id ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-[var(--border)]'
            )}
          >
            <div className="flex h-10">
              <span className="flex-1" style={{ backgroundColor: p.primary }} />
              <span className="w-1/3" style={{ backgroundColor: p.accent }} />
            </div>
            <span className="px-2 py-1 text-[11px] font-medium">{p.name}</span>
          </button>
        ))}
      </div>
      {logoPalette.length > 0 && (
        <div className="mt-3">
          <p className="mb-1 text-xs text-[var(--muted)]">From your logo</p>
          <div className="flex flex-wrap gap-2">
            {logoPalette.map((hex) => (
              <button
                key={hex}
                type="button"
                disabled={disabled}
                className="h-9 w-9 rounded-lg border border-[var(--border)] shadow-sm"
                style={{ backgroundColor: hex }}
                title={hex}
                onClick={() => {
                  setPrimary(hex);
                  onApply({ primary: hex, accent, message: hex });
                }}
              />
            ))}
          </div>
        </div>
      )}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="text-xs text-[var(--muted)]">
          Primary
          <div className="mt-1 flex gap-2">
            <input
              type="color"
              value={primary}
              disabled={disabled}
              onChange={(e) => setPrimary(e.target.value)}
              className="h-9 w-12 cursor-pointer rounded border border-[var(--border)]"
            />
            <input
              value={primary}
              disabled={disabled}
              onChange={(e) => setPrimary(e.target.value)}
              className="flex-1 rounded-lg border border-[var(--border)] bg-transparent px-2 text-sm"
            />
          </div>
        </label>
        <label className="text-xs text-[var(--muted)]">
          Accent
          <div className="mt-1 flex gap-2">
            <input
              type="color"
              value={accent}
              disabled={disabled}
              onChange={(e) => setAccent(e.target.value)}
              className="h-9 w-12 cursor-pointer rounded border border-[var(--border)]"
            />
            <input
              value={accent}
              disabled={disabled}
              onChange={(e) => setAccent(e.target.value)}
              className="flex-1 rounded-lg border border-[var(--border)] bg-transparent px-2 text-sm"
            />
          </div>
        </label>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
        <span className={contrastOk ? 'text-emerald-600' : 'text-amber-600'}>
          Contrast on white: {ratio ? ratio.toFixed(1) : '—'}:1 {contrastOk ? '(OK)' : '(low)'}
        </span>
        <button
          type="button"
          disabled={disabled}
          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
          onClick={() =>
            onApply({
              primary,
              accent,
              message: `${primary} ${accent}`,
            })
          }
        >
          Use colours
        </button>
      </div>
      <ColorPreviewMini primary={primary} accent={accent} name={state.companyName || 'Your brand'} />
    </div>
  );
}

function ColorPreviewMini({
  primary,
  accent,
  name,
}: {
  primary: string;
  accent: string;
  name: string;
}) {
  return (
    <div
      className="mt-3 overflow-hidden rounded-lg border border-[var(--border)]"
      aria-hidden
    >
      <div className="px-3 py-2 text-xs font-semibold text-white" style={{ backgroundColor: primary }}>
        {name}
      </div>
      <div className="space-y-2 p-3" style={{ backgroundColor: accent + '22' }}>
        <div className="h-2 w-2/3 rounded bg-[var(--foreground)]/20" />
        <div className="h-8 rounded-lg" style={{ backgroundColor: primary }} />
      </div>
    </div>
  );
}