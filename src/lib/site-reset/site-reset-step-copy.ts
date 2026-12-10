import type { SiteResetProgressStep } from '@/lib/server/site-reset-progress';

export const SITE_RESET_UI_STEPS: SiteResetProgressStep[] = [
  'claiming',
  'removing_products',
  'clearing_setup',
  'publishing',
  'waiting_vercel',
];

export function siteResetStepsForUi(removeProducts: boolean): SiteResetProgressStep[] {
  return SITE_RESET_UI_STEPS.filter(
    (step) => step !== 'removing_products' || removeProducts
  );
}

const STEP_LABELS: Record<SiteResetProgressStep, string> = {
  claiming: 'Recording your approved reset',
  removing_products: 'Removing products from your catalog',
  clearing_setup: 'Clearing your site setup',
  publishing: 'Publishing reset configuration to your repository',
  waiting_vercel:
    'Rebuilding your site on Vercel (this usually takes a couple of minutes)',
  complete: 'Your site is ready for fresh setup',
  failed: 'Reset failed',
};

export function siteResetStepLabel(step: SiteResetProgressStep): string {
  return STEP_LABELS[step];
}

export function siteResetStepStatus(
  step: SiteResetProgressStep,
  active: SiteResetProgressStep,
  removeProducts: boolean
): 'complete' | 'current' | 'upcoming' {
  const order = siteResetStepsForUi(removeProducts);
  const activeIndex = order.indexOf(active);
  const stepIndex = order.indexOf(step);
  if (stepIndex < 0) return 'upcoming';
  if (stepIndex < activeIndex) return 'complete';
  if (stepIndex === activeIndex) return 'current';
  return 'upcoming';
}