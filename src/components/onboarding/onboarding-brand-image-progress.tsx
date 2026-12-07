'use client';

import { Loader2 } from 'lucide-react';
import { uiString } from '@/lib/i18n/onboarding-ui';

export function OnboardingBrandImageProgress({
  kind,
  language,
}: {
  kind: 'logo' | 'banner';
  language: string;
}) {
  const titleKey = kind === 'logo' ? 'brandImageProgressLogo' : 'brandImageProgressBanner';
  return (
    <div
      className="flex items-start gap-3 border-t border-[var(--border)] bg-[var(--surface)]/80 px-4 py-4"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[var(--brand)]" aria-hidden />
      <div>
        <p className="text-sm font-medium text-[var(--foreground)]">
          {uiString(language, titleKey)}
        </p>
        <p className="mt-1 text-xs text-[var(--muted)]">
          {uiString(language, 'brandImageProgressHint')}
        </p>
      </div>
    </div>
  );
}