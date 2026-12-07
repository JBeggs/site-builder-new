import type { ChatMessage } from '@/lib/onboarding/types';
import type { OnboardingState } from '@/lib/onboarding/types';
import { runScriptedOnboardingTurn } from './onboarding-script';
import { aiConfigured, chatCompletion } from './ai-client';
import { languageLabel } from '@/lib/i18n/onboarding-languages';
import {
  appendOptionsToMessage,
  onboardingOptionsForPhase,
} from '@/lib/onboarding/onboarding-options';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { mustChooseLanguageFirst } from '@/lib/onboarding/language-gate';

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
  usedAi: boolean;
}> {
  const resolved = resolvePhaseFromAnswers(params.state);

  if (mustChooseLanguageFirst(resolved)) {
    return { ...runScriptedOnboardingTurn(params.messages, resolved), usedAi: false };
  }

  if (resolved.phase === 'account_password' || resolved.phase === 'account_email') {
    return { ...runScriptedOnboardingTurn(params.messages, resolved), usedAi: false };
  }

  if (!aiConfigured()) {
    return { ...runScriptedOnboardingTurn(params.messages, resolved), usedAi: false };
  }

  const lang = resolved.chatLanguage || 'en';
  const langName = languageLabel(lang);

  try {
    const system = `You are a friendly website onboarding assistant.
- Chat language: ${langName} (${lang}). Reply ONLY in that language.
- Store all business data in ENGLISH via update_onboarding_state (translate user answers).
- Ask ONE question at a time. NEVER ask open-ended without listing concrete choices.
- Language is already chosen. NEVER ask for password — the app collects passwords in a secure masked field.
- Account email only; when email is set the UI will prompt for password separately.
- Always end your reply by listing numbered or bulleted options the user can tap (business types, layouts modern/classic/minimal/bold, brand hex colours, product yes/no, etc.).
- Say "What can I do here?" and include the options in the message.
- Collect: company name, business type, address, contact, social (or skip), brand colour hex, layout, products.
Current state JSON: ${JSON.stringify(resolved)}`;

    const { content, toolCalls } = await chatCompletion({
      system,
      messages: params.messages.map((m) => ({ role: m.role, content: m.content })),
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
    const base =
      content || 'Thanks — pick one of the options below or type your own answer.';
    return {
      assistantMessage: appendOptionsToMessage(base, phase, state),
      state,
      quickReplies: opts.options,
      usedAi: true,
    };
  } catch {
    return { ...runScriptedOnboardingTurn(params.messages, resolved), usedAi: false };
  }
}