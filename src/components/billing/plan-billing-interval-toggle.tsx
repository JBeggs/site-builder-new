'use client';

import { cn } from '@/lib/utils';
import type { BillingInterval } from '@/config/billing-checkout';
import { uiString } from '@/lib/i18n/onboarding-ui';

export function PlanBillingIntervalToggle({
  value,
  onChange,
  className,
  lang = 'en',
}: {
  value: BillingInterval;
  onChange: (interval: BillingInterval) => void;
  className?: string;
  lang?: string;
}) {
  return (
    <div
      className={cn('inline-flex rounded-lg border border-[var(--border)] p-0.5', className)}
      role="group"
      aria-label={uiString(lang, 'billingIntervalAria')}
      data-testid="plan-billing-interval-toggle"
    >
      <IntervalButton
        pressed={value === 'monthly'}
        onClick={() => onChange('monthly')}
        testId="plan-interval-monthly"
      >
        {uiString(lang, 'billingMonthly')}
      </IntervalButton>
      <IntervalButton
        pressed={value === 'annual'}
        onClick={() => onChange('annual')}
        testId="plan-interval-annual"
      >
        {uiString(lang, 'billingAnnual')}
      </IntervalButton>
    </div>
  );
}

function IntervalButton({
  children,
  pressed,
  onClick,
  testId,
}: {
  children: React.ReactNode;
  pressed: boolean;
  onClick: () => void;
  testId: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
        pressed
          ? 'bg-indigo-600 text-white'
          : 'text-[var(--muted)] hover:bg-[var(--surface)]'
      )}
    >
      {children}
    </button>
  );
}