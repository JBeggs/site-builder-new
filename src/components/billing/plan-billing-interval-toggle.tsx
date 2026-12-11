'use client';

import { cn } from '@/lib/utils';
import type { BillingInterval } from '@/config/billing-checkout';

export function PlanBillingIntervalToggle({
  value,
  onChange,
  className,
}: {
  value: BillingInterval;
  onChange: (interval: BillingInterval) => void;
  className?: string;
}) {
  return (
    <div
      className={cn('inline-flex rounded-lg border border-[var(--border)] p-0.5', className)}
      role="group"
      aria-label="Billing interval"
      data-testid="plan-billing-interval-toggle"
    >
      <IntervalButton
        pressed={value === 'monthly'}
        onClick={() => onChange('monthly')}
        testId="plan-interval-monthly"
      >
        Monthly
      </IntervalButton>
      <IntervalButton
        pressed={value === 'annual'}
        onClick={() => onChange('annual')}
        testId="plan-interval-annual"
      >
        Annual (2 months free)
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