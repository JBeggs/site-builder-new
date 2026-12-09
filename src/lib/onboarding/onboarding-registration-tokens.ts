import { uiString } from '@/lib/i18n/onboarding-ui';
import type { OnboardingState } from './types';

export const OWNER_EMAIL_MY_ACCOUNT_TOKEN = '__owner_email_use_existing__';
export const OWNER_EMAIL_DIFFERENT_TOKEN = '__owner_email_use_different__';

export function ownerEmailTakenQuickReplyLabels(language: string | undefined): string[] {
  return [
    uiString(language, 'ownerEmailMyAccount'),
    uiString(language, 'ownerEmailUseDifferent'),
  ];
}

export function isOwnerEmailMyAccountIntent(text: string, lang?: string): boolean {
  const t = text.trim();
  if (t === OWNER_EMAIL_MY_ACCOUNT_TOKEN) return true;
  return t === uiString(lang, 'ownerEmailMyAccount');
}

export function isOwnerEmailDifferentIntent(text: string, lang?: string): boolean {
  const t = text.trim();
  if (t === OWNER_EMAIL_DIFFERENT_TOKEN) return true;
  return t === uiString(lang, 'ownerEmailUseDifferent');
}

export function ownerEmailRegistrationStamp(
  email: string,
  available: boolean
): NonNullable<OnboardingState['ownerEmailRegistration']> {
  return { email, available, checkedAt: Date.now() };
}

export function contactPhoneRegistrationStamp(
  phone: string,
  lookupSupported: boolean
): NonNullable<OnboardingState['contactPhoneRegistration']> {
  return { phone, available: true, checkedAt: Date.now(), lookupSupported };
}