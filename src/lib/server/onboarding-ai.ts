import type { ChatMessage } from '@/lib/onboarding/types';
import type { OnboardingState } from '@/lib/onboarding/types';
import { runScriptedOnboardingTurn } from './onboarding-script';

const UPDATE_STATE_TOOL = {
  type: 'function' as const,
  function: {
    name: 'update_onboarding_state',
    description: 'Merge structured onboarding fields gathered from the conversation.',
    parameters: {
      type: 'object',
      properties: {
        phase: { type: 'string' },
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
        assistantNotes: { type: 'string' },
      },
    },
  },
};

export async function runOnboardingAiTurn(params: {
  messages: ChatMessage[];
  state: OnboardingState;
}): Promise<{ assistantMessage: string; state: OnboardingState; quickReplies?: string[] }> {
  const key = process.env.AI_API_KEY;
  const baseUrl = process.env.AI_BASE_URL || 'https://api.openai.com/v1';
  const model = process.env.AI_MODEL || 'gpt-4o-mini';

  if (!key) {
    return runScriptedOnboardingTurn(params.messages, params.state);
  }

  try {
    const system = `You are a friendly website onboarding assistant. Ask ONE question at a time. Collect: account email/password, company name, what they sell, address, contact email/phone, optional social links, brand hex colour, optional logo, layout (modern/classic/minimal), and 1-2 products with prices. Use update_onboarding_state when you learn fields. Current JSON state: ${JSON.stringify(params.state)}`;
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: system },
          ...params.messages.map((m) => ({ role: m.role, content: m.content })),
        ],
        tools: [UPDATE_STATE_TOOL],
        tool_choice: 'auto',
      }),
    });
    if (!res.ok) throw new Error(await res.text());
    const data = (await res.json()) as {
      choices?: {
        message?: {
          content?: string | null;
          tool_calls?: { function?: { name?: string; arguments?: string } }[];
        };
      }[];
    };
    const message = data.choices?.[0]?.message;
    let state = { ...params.state };

    for (const call of message?.tool_calls || []) {
      if (call.function?.name === 'update_onboarding_state' && call.function.arguments) {
        const patch = JSON.parse(call.function.arguments) as Partial<OnboardingState>;
        state = { ...state, ...patch, products: state.products };
      }
    }

    const text =
      message?.content?.trim() ||
      'Thanks! Could you tell me a bit more so we can finish your site setup?';
    return { assistantMessage: text, state };
  } catch {
    return runScriptedOnboardingTurn(params.messages, params.state);
  }
}