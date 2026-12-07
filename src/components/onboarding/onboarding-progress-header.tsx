'use client';

import { onboardingProgressForPhase } from '@/lib/onboarding/onboarding-progress';
import type { OnboardingState } from '@/lib/onboarding/types';
import { cn } from '@/lib/utils';

export function OnboardingProgressHeader({
  state,
  language,
}: {
  state: OnboardingState;
  language: string;
}) {
  const { sectionLabel, sectionIndex, sectionTotal, stepInSection, stepsInSection } =
    onboardingProgressForPhase(state);
  const pct = Math.min(
    100,
    Math.round((stepInSection / Math.max(stepsInSection, 1)) * 100)
  );

  return (
    <div className="space-y-2 border-b border-[var(--border)] bg-[var(--surface)]/80 px-4 py-3 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
        <span className="font-medium text-[var(--foreground)]">
          {sectionLabel}
          <span className="ml-1.5 font-normal text-[var(--muted)]">
            ·{' '}
            {language === 'af'
              ? 'Afdeling'
              : language === 'zu'
                ? 'Isigaba'
                : language === 'xh'
                  ? 'Icandelo'
                  : 'Section'}{' '}
            {sectionIndex}/{sectionTotal}
          </span>
        </span>
        <span>
          {language === 'af'
            ? 'Stap'
            : language === 'zu'
              ? 'Isinyathelo'
              : language === 'xh'
                ? 'Inyathelo'
                : 'Step'}{' '}
          {stepInSection} /{' '}
          {stepsInSection}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--border)]">
        <div
          className={cn('h-full rounded-full bg-indigo-500 transition-all duration-500 ease-out dark:bg-indigo-400')}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}