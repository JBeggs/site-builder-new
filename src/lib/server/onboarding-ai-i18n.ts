import type { OnboardingState } from '@/lib/onboarding/types';
import { isScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { translateUserFacingLines } from '@/lib/i18n/onboarding-ui-translate';

export async function localizeScriptedTurnResult<T extends {
  assistantMessage: string;
  quickReplies?: string[];
  state: OnboardingState;
}>(result: T): Promise<T> {
  const lang = result.state.chatLanguage;
  if (!lang || isScriptedChatLang(lang)) return result;
  const lines = [result.assistantMessage, ...(result.quickReplies ?? [])];
  const translated = await translateUserFacingLines(
    lang,
    lines,
    result.state.chatLanguageCustom
  );
  return {
    ...result,
    assistantMessage: translated[0] ?? result.assistantMessage,
    quickReplies:
      translated.length > 1 ? translated.slice(1) : result.quickReplies,
  };
}