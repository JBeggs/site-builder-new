'use client';

import { useMemo, useState } from 'react';
import {
  buildOnboardingSelectablePlanCards,
  type OnboardingPricingPlanCard,
} from '@/lib/onboarding/onboarding-pricing-plans';
import type { AiPlanId } from '@/config/ai-allowances';
import type { BillingInterval } from '@/config/billing-checkout';
import { onboardingPlanToken } from '@/lib/onboarding/onboarding-plan-selection';
import { PlanBillingIntervalToggle } from '@/components/billing/plan-billing-interval-toggle';
import { cn } from '@/lib/utils';

export function OnboardingSelectablePlanCards({
  language,
  plans: plansOverride,
  lead: leadOverride,
  selectedPlanId,
  billingInterval,
  onBillingIntervalChange,
  disabled,
  onSelectPlan,
  className,
}: {
  language?: string;
  plans?: OnboardingPricingPlanCard[];
  lead?: string;
  selectedPlanId?: AiPlanId;
  billingInterval?: BillingInterval;
  onBillingIntervalChange?: (interval: BillingInterval) => void;
  disabled?: boolean;
  onSelectPlan: (token: string, planId: AiPlanId, title: string, interval: BillingInterval) => void;
  className?: string;
}) {
  const [internalInterval, setInternalInterval] = useState<BillingInterval>(
    billingInterval ?? 'monthly'
  );
  const interval =
    billingInterval !== undefined && onBillingIntervalChange
      ? billingInterval
      : internalInterval;
  const handleIntervalChange = (next: BillingInterval) => {
    if (billingInterval === undefined || !onBillingIntervalChange) {
      setInternalInterval(next);
    }
    onBillingIntervalChange?.(next);
  };
  const built = useMemo(
    () => buildOnboardingSelectablePlanCards(language, interval),
    [language, interval]
  );
  const lead = leadOverride ?? built.lead;
  const plans = plansOverride ?? built.plans;

  return (
    <div
      data-testid="onboarding-selectable-plans"
      className={cn('mt-3 space-y-2', className)}
      role="radiogroup"
      aria-label={lead}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium leading-snug text-indigo-900/90 dark:text-indigo-100/90">
          {lead}
        </p>
        <PlanBillingIntervalToggle
          value={interval}
          onChange={handleIntervalChange}
          lang={language || 'en'}
        />
      </div>
      <ul className="space-y-2" role="list">
        {plans.map((plan) => {
          const selected = selectedPlanId === plan.id;
          return (
            <li key={plan.id}>
              <button
                type="button"
                data-testid={`onboarding-plan-card-${plan.id}`}
                disabled={disabled}
                aria-pressed={selected}
                onClick={() =>
                  onSelectPlan(onboardingPlanToken(plan.id), plan.id, plan.title, interval)
                }
                className={cn(
                  'surface-card w-full rounded-xl px-3 py-2.5 text-left transition',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600',
                  selected
                    ? 'ring-2 ring-indigo-600 ring-offset-2 ring-offset-[var(--background)]'
                    : 'hover:border-indigo-300 dark:hover:border-indigo-700'
                )}
              >
                <p className="text-sm font-semibold text-[var(--foreground)]">{plan.title}</p>
                <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-[var(--muted)]">
                  {plan.lines.map((line) => (
                    <li key={line} className="flex gap-1.5">
                      <span aria-hidden className="text-indigo-500">
                        •
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}