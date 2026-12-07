import type { OnboardingLanguageCode } from '@/lib/i18n/onboarding-languages';
import { uiString } from '@/lib/i18n/onboarding-ui';
import type { QuickReplyIntent } from './onboarding-quick-reply-intent';

type Lang = OnboardingLanguageCode | 'other' | string | undefined;

function langCode(chatLanguage: Lang): OnboardingLanguageCode {
  if (chatLanguage === 'af' || chatLanguage === 'zu') return chatLanguage;
  return 'en';
}

export function messageForQuickReplyIntent(
  intent: QuickReplyIntent,
  chatLanguage: Lang
): string {
  const lang = langCode(chatLanguage);
  switch (intent.kind) {
    case 'example_email':
      return uiString(lang, 'ownerEmailExampleTap');
    case 'ask_typed':
      if (intent.reason === 'email') return uiString(lang, 'ownerEmailTypePrompt');
      if (intent.reason === 'company') return uiString(lang, 'companyNameTypePrompt');
      if (intent.reason === 'business') return uiString(lang, 'businessTypeTypePrompt');
      if (intent.reason === 'hex') return uiString(lang, 'brandColorTypePrompt');
      if (intent.reason === 'logo') return uiString(lang, 'logoDescribePrompt');
      if (intent.reason === 'social') return uiString(lang, 'socialUrlPrompt');
      return uiString(lang, 'contactTypeDetailsPrompt');
    default:
      return uiString(lang, 'accountEmailPrompt');
  }
}