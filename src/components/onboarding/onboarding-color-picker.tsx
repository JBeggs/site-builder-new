'use client';

import { Check } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BRAND_PALETTES } from '@/config/brand-palettes';
import { contrastPassesAaBody, contrastRatio } from '@/lib/color/contrast';
import { extractPaletteFromDataUrl } from '@/lib/color/extract-logo-palette';
import type { OnboardingState } from '@/lib/onboarding/types';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { cn } from '@/lib/utils';

export function OnboardingColorPicker({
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
    primary: string;
    accent: string;
    paletteId?: string;
    message: string;
  }) => void;
  onLivePreview?: (primary: string, accent: string) => void;
}) {
  const [primary, setPrimary] = useState(state.brandColor || '#4F46E5');
  const [accent, setAccent] = useState(state.secondaryColor || '#818CF8');
  const [selectedPaletteId, setSelectedPaletteId] = useState<string | undefined>(
    state.selectedPaletteId
  );
  const [customOpen, setCustomOpen] = useState(false);
  const [logoPalette, setLogoPalette] = useState<string[]>([]);

  useEffect(() => {
    setPrimary(state.brandColor || '#4F46E5');
    setAccent(state.secondaryColor || '#818CF8');
    setSelectedPaletteId(state.selectedPaletteId);
  }, [state.brandColor, state.secondaryColor, state.selectedPaletteId]);

  useEffect(() => {
    onLivePreview?.(primary, accent);
  }, [primary, accent, onLivePreview]);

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

  const pickPalette = (id: string) => {
    const p = BRAND_PALETTES.find((x) => x.id === id);
    if (!p) return;
    setSelectedPaletteId(id);
    setPrimary(p.primary);
    setAccent(p.accent);
  };

  const confirm = () => {
    onConfirm({
      primary,
      accent,
      paletteId: selectedPaletteId,
      message: selectedPaletteId
        ? `palette:${selectedPaletteId}`
        : `brand_colors:apply:${primary}:${accent}`,
    });
  };

  return (
    <div className="mx-4 mb-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
        {uiString(lang, 'brandColoursTitle')}
      </p>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-5">
        {BRAND_PALETTES.map((p) => {
          const selected = selectedPaletteId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              disabled={disabled}
              onClick={() => pickPalette(p.id)}
              title={p.name}
              className={cn(
                'relative aspect-square overflow-hidden rounded-xl border-2 transition focus:outline-none focus:ring-2 focus:ring-indigo-300',
                selected ? 'border-indigo-600 ring-2 ring-indigo-200' : 'border-transparent hover:border-[var(--border)]'
              )}
            >
              <span className="absolute inset-0 flex flex-col">
                <span className="flex-[2]" style={{ backgroundColor: p.primary }} />
                <span className="flex-1" style={{ backgroundColor: p.accent }} />
              </span>
              {selected && (
                <span className="absolute bottom-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-indigo-700 shadow">
                  <Check className="h-3 w-3" aria-hidden />
                </span>
              )}
            </button>
          );
        })}
      </div>
      {logoPalette.length > 0 && (
        <div className="mt-3">
          <p className="mb-1 text-xs text-[var(--muted)]">{uiString(lang, 'brandColoursFromLogo')}</p>
          <div className="flex flex-wrap gap-2">
            {logoPalette.map((hex) => (
              <button
                key={hex}
                type="button"
                disabled={disabled}
                className="h-10 w-10 rounded-xl border border-[var(--border)] shadow-sm"
                style={{ backgroundColor: hex }}
                title={hex}
                onClick={() => {
                  setSelectedPaletteId(undefined);
                  setPrimary(hex);
                }}
              />
            ))}
          </div>
        </div>
      )}
      <button
        type="button"
        className="mt-3 text-xs font-medium text-indigo-600 hover:text-indigo-800 dark:text-indigo-400"
        onClick={() => setCustomOpen((v) => !v)}
      >
        {uiString(lang, customOpen ? 'customColoursHide' : 'customColoursShow')}
      </button>
      {customOpen && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <ColourField
            label={uiString(lang, 'brandPrimaryLabel')}
            value={primary}
            disabled={disabled}
            onChange={(v) => {
              setSelectedPaletteId(undefined);
              setPrimary(v);
            }}
          />
          <ColourField
            label={uiString(lang, 'brandAccentLabel')}
            value={accent}
            disabled={disabled}
            onChange={(v) => {
              setSelectedPaletteId(undefined);
              setAccent(v);
            }}
          />
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={contrastOk ? 'text-emerald-600' : 'text-amber-600'}>
          {uiString(lang, 'brandContrastPrefix')} {ratio ? ratio.toFixed(1) : '—'}:1{' '}
          {contrastOk ? uiString(lang, 'brandContrastOk') : uiString(lang, 'brandContrastLow')}
        </span>
        <button
          type="button"
          disabled={disabled}
          className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          onClick={confirm}
        >
          {uiString(lang, 'useTheseColours')}
        </button>
      </div>
      <ColorPreviewMini
        primary={primary}
        accent={accent}
        name={state.companyName || uiString(lang, 'placeholderCompanyName')}
      />
    </div>
  );
}

function ColourField({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <label className="text-xs text-[var(--muted)]">
      {label}
      <div className="mt-1 flex gap-2">
        <input
          type="color"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-12 cursor-pointer rounded-lg border border-[var(--border)]"
        />
        <input
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-transparent px-2 text-sm font-mono"
        />
      </div>
    </label>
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
      <div className="space-y-2 p-3" style={{ backgroundColor: `${accent}22` }}>
        <div className="h-2 w-2/3 rounded bg-[var(--foreground)]/20" />
        <div className="h-8 rounded-lg" style={{ backgroundColor: primary }} />
      </div>
    </div>
  );
}