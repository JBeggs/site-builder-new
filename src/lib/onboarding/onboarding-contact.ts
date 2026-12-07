import type { OnboardingState } from './types';
import { isOwnerEmailContactLabel } from './onboarding-quick-reply-policy';

export function isContactComplete(state: OnboardingState): boolean {
  if (state.contactStepSkipped) return true;
  if (!state.contactEmail?.trim()) return false;
  if (state.contactPhone?.trim()) return true;
  if (state.contactPhoneSkipped) return true;
  return false;
}

export function isUseOwnerEmailContactIntent(text: string, ownerEmail?: string): boolean {
  if (!ownerEmail) return false;
  if (isOwnerEmailContactLabel(text, ownerEmail)) return true;
  return /^use owner email/i.test(text.trim());
}

export function isContactSkipIntent(text: string): boolean {
  return /^\s*skip\b/i.test(text.trim());
}