import type { OnboardingPhase, OnboardingState } from './types';
import {
  isAddressSkipIntent,
  isOnlineOnlyAddressIntent,
  ONLINE_ONLY_ADDRESS_OPTION,
} from './onboarding-address';
import {
  parseEmailInput,
  parseHttpUrlInput,
  parseSaPhoneInput,
} from './onboarding-field-validation';

export const EXAMPLE_OWNER_EMAIL = 'hello@myshop.co.za';

const EMAIL_INTENT_PHRASES = [
  'use a gmail i check daily',
  'use gmail',
  'my own email',
  'different email',
  'type my email',
  'i will type my email',
] as const;

export type QuickReplyIntent =
  | { kind: 'value'; value: string }
  | {
      kind: 'ask_typed';
      reason: 'email' | 'company' | 'business' | 'hex' | 'logo' | 'generic' | 'social';
    }
  | {
      kind: 'invalid';
      reason: 'email' | 'phone' | 'url';
    }
  | { kind: 'example_email' };

function norm(s: string): string {
  return s.trim().toLowerCase();
}

export { extractEmail } from './onboarding-field-validation';

export function isExampleOwnerEmail(email: string): boolean {
  return norm(email) === norm(EXAMPLE_OWNER_EMAIL);
}

/** Classify a quick-reply label before treating it as a field value. */
export function interpretQuickReply(
  label: string,
  phase: OnboardingPhase,
  _state: OnboardingState
): QuickReplyIntent {
  const t = label.trim();
  const lower = norm(t);

  if (phase === 'account_email') {
    if (EMAIL_INTENT_PHRASES.some((p) => lower === p || lower.includes(p))) {
      return { kind: 'ask_typed', reason: 'email' };
    }
    if (lower === norm(EXAMPLE_OWNER_EMAIL)) {
      return { kind: 'example_email' };
    }
    const parsed = parseEmailInput(t);
    if (parsed.ok && isExampleOwnerEmail(parsed.value)) {
      return { kind: 'example_email' };
    }
    if (parsed.ok) return { kind: 'value', value: parsed.value };
    if (t.length > 0) return { kind: 'invalid', reason: 'email' };
    return { kind: 'ask_typed', reason: 'email' };
  }

  if (phase === 'company_name') {
    if (!t || /^type my (own )?name$/i.test(t) || /^type my company name$/i.test(t)) {
      return { kind: 'ask_typed', reason: 'company' };
    }
    return { kind: 'value', value: t };
  }

  if (phase === 'address') {
    if (isOnlineOnlyAddressIntent(t) || t === ONLINE_ONLY_ADDRESS_OPTION) {
      return { kind: 'value', value: '__online_only__' };
    }
    const field = _state.addressCollectField;
    if (isAddressSkipIntent(t) && (field === 'suburb' || field === 'postal')) {
      return { kind: 'value', value: '__skip_field__' };
    }
    return { kind: 'value', value: t };
  }

  if (phase === 'what_you_sell') {
    if (/^other \(type yours\)$/i.test(t)) {
      return { kind: 'ask_typed', reason: 'business' };
    }
    return { kind: 'value', value: t };
  }

  if (phase === 'contact') {
    if (/^use owner email/i.test(t) || t === '__use_owner_email__') {
      return { kind: 'value', value: '__use_owner_email__' };
    }
    if (/^\s*skip\b/i.test(t) || t === '__contact_skip__') {
      return { kind: 'value', value: '__contact_skip__' };
    }
    const contactEmail = parseEmailInput(t);
    if (contactEmail.ok && isExampleOwnerEmail(contactEmail.value)) {
      return { kind: 'ask_typed', reason: 'email' };
    }
    if (contactEmail.ok) return { kind: 'value', value: contactEmail.value };
    const phone = parseSaPhoneInput(t);
    if (phone.ok) return { kind: 'value', value: phone.value };
    if (t.length > 0) {
      return { kind: 'invalid', reason: t.includes('@') ? 'email' : 'phone' };
    }
    return { kind: 'value', value: t };
  }

  if (phase === 'social') {
    if (/^\s*skip\b/i.test(t) || /^skip for now$/i.test(t)) {
      return { kind: 'value', value: 'skip' };
    }
    if (/facebook/i.test(t) || t === '__social_facebook__') {
      return { kind: 'ask_typed', reason: 'social' };
    }
    if (/instagram/i.test(t) || t === '__social_instagram__') {
      return { kind: 'ask_typed', reason: 'social' };
    }
    if (t.length > 0) {
      const url = parseHttpUrlInput(t);
      if (url.ok) return { kind: 'value', value: url.value };
      return { kind: 'invalid', reason: 'url' };
    }
    return { kind: 'value', value: t };
  }

  if (phase === 'brand_colors') {
    if (/custom \(type hex\)/i.test(t)) {
      return { kind: 'ask_typed', reason: 'hex' };
    }
    return { kind: 'value', value: t };
  }

  if (phase === 'logo') {
    if (/generate logo with ai/i.test(t) || t === '__gen_logo__') {
      return { kind: 'value', value: '__gen_logo__' };
    }
    if (/generate banner with ai/i.test(t) || t === '__gen_banner__') {
      return { kind: 'value', value: '__gen_banner__' };
    }
    if (/upload my logo/i.test(t) || t === '__upload_logo__') {
      return { kind: 'value', value: '__upload_logo__' };
    }
    if (/upload my banner/i.test(t) || t === '__upload_banner__') {
      return { kind: 'value', value: '__upload_banner__' };
    }
    if (/skip logo/i.test(t) || /skip banner/i.test(t) || t === 'skip') {
      return { kind: 'value', value: '__branding_skip__' };
    }
    return { kind: 'value', value: t };
  }

  if (phase === 'products') {
    if (/add products later/i.test(t) || t === '__products_later__') {
      return { kind: 'value', value: '__products_later__' };
    }
    if (/add another product/i.test(t) || t === '__products_another__') {
      return { kind: 'value', value: '__products_another__' };
    }
    if (/^use this description$/i.test(t) || t === '__products_use_draft__') {
      return { kind: 'value', value: '__products_use_draft__' };
    }
    if (/^\s*skip\b/i.test(t)) {
      return { kind: 'value', value: '__skip_optional__' };
    }
    return { kind: 'value', value: t };
  }

  return { kind: 'value', value: t };
}