import type { ChatMessage } from './types';
import { LANGUAGE_OPTIONS } from '@/lib/i18n/onboarding-languages';
import { OPTIONS_HINT_EN } from './onboarding-options';

export const ONBOARDING_LANGUAGE_PROMPT =
  'Welcome! Which language would you like for this chat? / Welkom! Watter taal? / Siyakwamukela! Ulimi luni?';

export function languageQuickReplyLabels(): string[] {
  return LANGUAGE_OPTIONS.map((l) => l.label);
}

export function seedOpeningMessages(): ChatMessage[] {
  const list = LANGUAGE_OPTIONS.map((l) => `• ${l.label}`).join('\n');
  return [
    {
      id: 'opening-language',
      role: 'assistant',
      content: `${ONBOARDING_LANGUAGE_PROMPT}\n\n${OPTIONS_HINT_EN}\n${list}`,
      createdAt: Date.now(),
    },
  ];
}