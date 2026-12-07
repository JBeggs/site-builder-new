'use client';

import { useMemo, useState } from 'react';
import type { FeatureConsentId } from '@/lib/commerce/feature-consent';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { uiString } from '@/lib/i18n/onboarding-ui';
import {
  applyOptionalExtrasSelection,
  offeredOptionalExtras,
  OPTIONAL_EXTRAS_CONTINUE_TOKEN,
  OPTIONAL_EXTRAS_SKIP_TOKEN,
} from '@/lib/onboarding/optional-extras';
import type { OnboardingState } from '@/lib/onboarding/types';

export function OnboardingOptionalExtrasPanel({
  state,
  language,
  disabled,
  onSubmit,
}: {
  state: OnboardingState;
  language: string;
  disabled?: boolean;
  onSubmit: (nextState: OnboardingState, outboundToken: string) => void;
}) {
  const rows = useMemo(() => offeredOptionalExtras(state), [state]);
  const [selected, setSelected] = useState<FeatureConsentId[]>([]);

  const toggle = (id: FeatureConsentId, allowed: boolean) => {
    if (!allowed) return;
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4">
      <p className="mb-3 text-sm font-medium text-[var(--foreground)]">
        {uiString(language, 'optionalExtrasTitle')}
      </p>
      <p className="mb-4 text-xs text-[var(--muted)]">{uiString(language, 'optionalExtrasHint')}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {rows.map((row) => {
          const on = selected.includes(row.id);
          return (
            <button
              key={row.id}
              type="button"
              disabled={disabled || !row.allowed}
              onClick={() => toggle(row.id, row.allowed)}
              className={cn(
                'rounded-xl border p-3 text-left transition',
                on
                  ? 'border-indigo-600 bg-indigo-50/90 dark:bg-indigo-950/40'
                  : 'border-[var(--border)] bg-[var(--background)]',
                !row.allowed && 'cursor-not-allowed opacity-50'
              )}
            >
              <p className="text-sm font-semibold text-[var(--foreground)]">{row.title}</p>
              <p className="mt-1 text-xs text-[var(--muted)]">{row.description}</p>
              <p className="mt-1 text-[10px] text-[var(--muted)]">{row.planNote}</p>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() =>
            onSubmit(applyOptionalExtrasSelection(state, []), OPTIONAL_EXTRAS_SKIP_TOKEN)
          }
        >
          {uiString(language, 'optionalExtrasSkip')}
        </Button>
        <Button
          type="button"
          disabled={disabled}
          onClick={() =>
            onSubmit(
              applyOptionalExtrasSelection(state, selected),
              OPTIONAL_EXTRAS_CONTINUE_TOKEN
            )
          }
        >
          {uiString(language, 'optionalExtrasContinue')}
        </Button>
      </div>
    </div>
  );
}