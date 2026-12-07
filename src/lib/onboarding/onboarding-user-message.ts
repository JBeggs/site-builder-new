import type { OnboardingPhase } from './types';
import { normalizeOnboardingQuickReply } from './onboarding-options';
import { localizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';

const OUTBOUND_LABELS: Record<string, string> = {
  __gen_logo__: 'Generate logo with AI',
  __gen_banner__: 'Generate banner with AI',
  __upload_logo__: 'Upload my logo',
  __upload_banner__: 'Upload my banner',
  __branding_skip__: 'Skip',
  __use_owner_email__: 'Use owner email',
  __contact_skip__: 'Skip',
  __social_facebook__: 'Facebook',
  __social_instagram__: 'Instagram',
  __products_later__: 'Add products later',
  __products_another__: 'Add another product',
  __products_use_draft__: 'Use draft description',
  __pay_yoco__: 'Yoco',
  __pay_payfast__: 'PayFast',
  __pay_both__: 'Both Yoco and PayFast',
  __pay_later__: 'Decide later',
  skip: 'Skip',
};

/** Text shown in the user chat bubble (never internal quick-reply tokens). */
export function userMessageDisplayText(
  raw: string,
  phase: OnboardingPhase,
  chatLanguage?: string
): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;

  const normalized = normalizeOnboardingQuickReply(trimmed, phase, chatLanguage);
  if (normalized && normalized !== trimmed && !normalized.startsWith('__')) {
    return trimmed;
  }

  const english = OUTBOUND_LABELS[trimmed] ?? OUTBOUND_LABELS[normalized];
  if (english) return localizeOnboardingOption(english, chatLanguage);

  return localizeOnboardingOption(trimmed, chatLanguage);
}

export function logoAllowanceExceededMessage(params: {
  kind: 'logo' | 'banner';
  monthlyUsed: number;
  monthlyLimit: number;
}): string {
  const { kind, monthlyUsed, monthlyLimit } = params;
  return (
    `You've used ${monthlyUsed} of ${monthlyLimit} AI edits this month. ` +
    `Generating a ${kind} uses one AI edit. Upload your own ${kind} or skip — you can continue on the Free plan.`
  );
}