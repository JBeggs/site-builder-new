import type { ChatMessage } from '@/lib/onboarding/types';
import type { OnboardingState } from '@/lib/onboarding/types';
import { runScriptedOnboardingTurn } from './onboarding-script';
import { localizeScriptedTurnResult } from './onboarding-ai-i18n';
import { aiConfigured, chatCompletion } from './ai-client';
import { languageLabel } from '@/lib/i18n/onboarding-languages';
import { isScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { assistantMessage } from '@/lib/i18n/onboarding-assistant-copy';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import {
  appendOptionsToMessage,
  onboardingOptionsForPhase,
} from '@/lib/onboarding/onboarding-options';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { mustChooseLanguageFirst } from '@/lib/onboarding/language-gate';
import {
  messageAsksForPassword,
  redactStateForAiPrompt,
  sanitizeAssistantReply,
  scrubPasswordFromUserText,
} from '@/lib/onboarding/onboarding-chat-sanitize';
import { scrubChatMessageContentForServer } from '@/lib/onboarding/onboarding-chat-image-sanitize';

const UPDATE_STATE_TOOL = {
  type: 'function' as const,
  function: {
    name: 'update_onboarding_state',
    description:
      'Merge onboarding fields. ALL string fields must be English (translate from user). Never set password — password is collected via secure UI only.',
    parameters: {
      type: 'object',
      properties: {
        phase: { type: 'string' },
        chatLanguage: { type: 'string' },
        email: { type: 'string' },
        companyName: { type: 'string' },
        whatYouSell: { type: 'string' },
        description: { type: 'string' },
        addressLine: { type: 'string' },
        contactEmail: { type: 'string' },
        contactPhone: { type: 'string' },
        brandColor: { type: 'string' },
        layout: { type: 'string', enum: ['modern', 'classic', 'minimal', 'bold'] },
      },
    },
  },
};

export async function runOnboardingAiTurn(params: {
  messages: ChatMessage[];
  state: OnboardingState;
}): Promise<{
  assistantMessage: string;
  state: OnboardingState;
  quickReplies?: string[];
  embedPricingPlans?: boolean;
  pricingPlans?: { id: string; title: string; lines: string[] }[];
  pricingPlansLead?: string;
  usedAi: boolean;
}> {
  const resolved = resolvePhaseFromAnswers(params.state);

  const scripted = async () =>
    localizeScriptedTurnResult({
      ...runScriptedOnboardingTurn(params.messages, resolved),
      usedAi: false as const,
    });

  if (mustChooseLanguageFirst(resolved)) {
    return scripted();
  }

  if (isScriptedChatLang(resolved.chatLanguage)) {
    return scripted();
  }

  if (
    resolved.phase === 'account_password' ||
    resolved.phase === 'account_email' ||
    resolved.phase === 'products'
  ) {
    return scripted();
  }

  if (!aiConfigured()) {
    return scripted();
  }

  const lang = resolved.chatLanguage || 'en';
  const langName =
    lang === 'other' && resolved.chatLanguageCustom?.trim()
      ? resolved.chatLanguageCustom.trim()
      : languageLabel(lang);

  try {
    const system = `You are a friendly website onboarding assistant.
- Chat language: ${langName} (${lang}). Reply ONLY in that language.
- Store all business data in ENGLISH via update_onboarding_state (translate user answers).
- Ask ONE question at a time. NEVER ask open-ended without listing concrete choices.
- Language is already chosen. NEVER ask for password in chat — passwords use a masked field only.
- NEVER say "email and password on one line" or similar. Account email in chat only; password is UI-only.
- Do NOT repeat a welcome or "I'm your site setup assistant" intro — the app already showed the language greeting.
- Quick-reply choices are shown as separate UI chips/cards — do NOT duplicate them as bullets in your message and do NOT say "What can I do here?".
- NEVER invent example emails, phone numbers, street addresses, business names, URLs, or prices as suggestions or quick-reply labels. Only intents (Skip, Online only, layout names, etc.) or the user's real data already in state JSON may appear as choices — the app builds buttons.
- Pricing (ZAR): Free plan includes limited monthly AI edits; paid plan prices are only Start R99, Grow R249, Business R449/month and credit packs from project config — never invent other prices. Give a brief free-vs-paid note once early in onboarding, not every step. When the user asks for paid-only capabilities (online payments, extra AI, AI images beyond allowance), mention the configured price/plan gently and let them continue on Free.
- Keep replies short; ask one clear question when collecting a field.
- Collect: company name, business type, address, contact, social (or skip), brand colour hex, layout. Products are collected separately in chat — NEVER invent or suggest product names, prices, or descriptions.
Current state JSON: ${JSON.stringify(redactStateForAiPrompt(resolved))}`;

    const { content, toolCalls } = await chatCompletion({
      system,
      messages: params.messages.map((m) => ({
        role: m.role,
        content:
          m.role === 'user'
            ? scrubPasswordFromUserText(
                scrubChatMessageContentForServer(m.content, m.imageAttachmentKind)
              )
            : m.content,
      })),
      tools: [UPDATE_STATE_TOOL],
    });

    let state = resolvePhaseFromAnswers({ ...resolved });
    for (const call of toolCalls || []) {
      if (call.name === 'update_onboarding_state') {
        const patch = JSON.parse(call.arguments) as Partial<OnboardingState>;
        const { password: _drop, ...safe } = patch as Partial<OnboardingState> & { password?: string };
        state = resolvePhaseFromAnswers({ ...state, ...safe, products: state.products });
      }
    }

    const phase = state.phase;
    const opts = onboardingOptionsForPhase(phase, state);
    const fallbackLang = asScriptedChatLang(resolved.chatLanguage);
    let base =
      content || assistantMessage(fallbackLang, 'aiThanksPickOption');
    if (messageAsksForPassword(base) || /site setup assistant/i.test(base)) {
      return localizeScriptedTurnResult({
        ...runScriptedOnboardingTurn(params.messages, state),
        usedAi: false,
      });
    }
    base = sanitizeAssistantReply(base, state);
    return {
      assistantMessage: appendOptionsToMessage(base, phase, state),
      state,
      quickReplies: opts.options,
      usedAi: true,
    };
  } catch {
    return localizeScriptedTurnResult({
      ...runScriptedOnboardingTurn(params.messages, resolved),
      usedAi: false,
    });
  }
}