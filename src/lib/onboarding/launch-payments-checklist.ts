import type { OnboardingState } from './types';

export function launchPaymentsChecklistVisible(state: OnboardingState): boolean {
  return (
    state.featureConsent?.online_card_checkout === true ||
    Boolean(
      state.paymentProviderChoice &&
        state.paymentProviderChoice !== 'undecided'
    )
  );
}

export function launchPaymentsProviderLabels(state: OnboardingState): string {
  const choice = state.paymentProviderChoice;
  if (!choice || choice === 'undecided') return 'Yoco / PayFast';
  if (choice === 'both') return 'Yoco and PayFast';
  if (choice === 'yoco') return 'Yoco';
  if (choice === 'payfast') return 'PayFast';
  return 'Yoco / PayFast';
}