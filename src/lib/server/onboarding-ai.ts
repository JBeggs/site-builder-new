import type { ChatMessage } from '@/lib/onboarding/types';
import type { OnboardingState } from '@/lib/onboarding/types';
import { runScriptedOnboardingTurn } from './onboarding-script';
import { aiConfigured, chatCompletion } from './ai-client';
import { languageLabel } from '@/lib/i18n/onboarding-languages';

const UPDATE_STATE_TOOL = {
  type: 'function' as const,
  function: {
    name: 'update_onboarding_state',
    description:
      'Merge onboarding fields. ALL string fields must be English (translate from user).',
    parameters: {
      type: 'object',
      properties: {
        phase: { type: 'string' },
        chatLanguage: { type: 'string' },
        email: { type: 'string' },
        password: { type: 'string' },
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
}): Promise<{ assistantMessage: string; state: OnboardingState; quickReplies?: string[] }> {
  if (!aiConfigured()) {
    return runScriptedOnboardingTurn(params.messages, params.state);
  }

  const lang = params.state.chatLanguage || 'en';
  const langName = languageLabel(lang);

  try {
    const system = `You are a friendly website onboarding assistant.
- Chat language: ${langName} (${lang}). Reply ONLY in that language.
- Store all business data in ENGLISH via update_onboarding_state (translate user answers).
- Ask ONE question at a time.
- If phase is "language", ask which language they want first (unless already set).
- Collect: language, account email/password, company name, what they sell, address, contact email/phone, social links, brand hex, layout, products with English names/descriptions/prices.
Current state JSON: ${JSON.stringify(params.state)}`;

    const { content, toolCalls } = await chatCompletion({
      system,
      messages: params.messages.map((m) => ({ role: m.role, content: m.content })),
      tools: [UPDATE_STATE_TOOL],
    });

    let state = { ...params.state };
    for (const call of toolCalls || []) {
      if (call.name === 'update_onboarding_state') {
        const patch = JSON.parse(call.arguments) as Partial<OnboardingState>;
        state = { ...state, ...patch, products: state.products };
      }
    }

    return {
      assistantMessage:
        content || 'Thanks — could you tell me a bit more so we can finish your site setup?',
      state,
    };
  } catch {
    return runScriptedOnboardingTurn(params.messages, params.state);
  }
}