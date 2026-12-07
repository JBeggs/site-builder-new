import { randomUUID } from 'crypto';
import type { ChatMessage } from '@/lib/onboarding/types';
import {
  emptyOnboardingState,
  type OnboardingState,
  type DraftProduct,
} from '@/lib/onboarding/types';
import type { StoreLayoutId } from '@/lib/site-config';
import { LANGUAGE_OPTIONS } from '@/lib/i18n/onboarding-languages';
import {
  languageQuickReplyLabels,
  ONBOARDING_LANGUAGE_PROMPT,
} from '@/lib/onboarding/opening-turn';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { aiConfigured } from './ai-client';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';

const LAYOUT_BLURBS: Record<StoreLayoutId, string> = {
  modern: 'Modern — roomy cards, rounded corners, friendly and bright.',
  classic: 'Classic — dense grid, traditional shop feel.',
  minimal: 'Minimal — lots of whitespace, editorial and calm.',
  bold: 'Bold — large type, strong shadows, high impact.',
};

function lastUserMessage(messages: ChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === 'user') return messages[i].content.trim();
  }
  return '';
}

function parsePrice(text: string): string | null {
  const m = text.match(/(\d+(?:\.\d{1,2})?)/);
  return m ? m[1] : null;
}

function suggestProducts(whatYouSell: string): DraftProduct[] {
  const base = whatYouSell.toLowerCase();
  const ideas =
    base.includes('bak') || base.includes('food') || base.includes('coffee')
      ? [
          { name: 'Sourdough Loaf', description: 'Slow-fermented daily bake.', price: '65' },
          { name: 'Butter Croissant', description: 'Flaky, buttery classic.', price: '28' },
        ]
      : base.includes('cloth') || base.includes('fashion')
        ? [
            { name: 'Essential Tee', description: 'Soft cotton everyday fit.', price: '299' },
            { name: 'Weekend Hoodie', description: 'Cozy layer for cool days.', price: '549' },
          ]
        : [
            { name: 'Starter Bundle', description: 'Our most popular starter pack.', price: '199' },
            { name: 'Premium Service', description: 'Hands-on support and delivery.', price: '499' },
          ];
  return ideas.map((p) => ({
    localId: randomUUID(),
    name: p.name,
    description: p.description,
    price: p.price,
    confirmed: false,
  }));
}

const SCRIPTED_CHAT_LANGS = new Set(['en', 'af', 'zu']);

export { ONBOARDING_LANGUAGE_PROMPT, languageQuickReplyLabels as languageQuickReplies };

export function runScriptedOnboardingTurn(
  messages: ChatMessage[],
  state: OnboardingState = emptyOnboardingState()
): { assistantMessage: string; state: OnboardingState; quickReplies?: string[] } {
  const input = lastUserMessage(messages);
  const next = resolvePhaseFromAnswers({ ...state, products: [...state.products] });

  if (!messages.length && next.phase === 'language') {
    return {
      assistantMessage: ONBOARDING_LANGUAGE_PROMPT,
      quickReplies: languageQuickReplyLabels(),
      state: next,
    };
  }

  const advance = (
    phase: OnboardingState['phase'],
    assistantMessage: string,
    quickReplies?: string[]
  ) => {
    next.phase = phase;
    return { assistantMessage, state: next, quickReplies };
  };

  switch (next.phase) {
    case 'language': {
      const pick = LANGUAGE_OPTIONS.find(
        (l) =>
          input.toLowerCase() === l.label.toLowerCase() ||
          input.toLowerCase() === l.code ||
          input.toLowerCase().includes(l.label.toLowerCase())
      );
      if (pick) {
        next.chatLanguage = pick.code;
      } else if (input) {
        next.chatLanguage = 'other';
        next.chatLanguageCustom = input;
      }
      if (!next.chatLanguage) {
        return {
          assistantMessage: 'Please pick a language from the buttons or type one.',
          quickReplies: LANGUAGE_OPTIONS.map((l) => l.label),
          state: next,
        };
      }
      const lang = next.chatLanguage;
      if (!SCRIPTED_CHAT_LANGS.has(lang) && !aiConfigured()) {
        return {
          assistantMessage: uiString('en', 'moreLanguagesNeedAi'),
          quickReplies: ['English', 'Afrikaans', 'isiZulu'],
          state: { ...next, chatLanguage: undefined },
        };
      }
      const langCode = SCRIPTED_CHAT_LANGS.has(lang) ? lang : 'en';
      return advance(
        'account',
        `${uiString(langCode, 'assistantSubtitle')} ${uiString(langCode, 'ownerEmail')}? (email / password)`
      );
    }
    case 'greeting':
      return advance(
        'account',
        "Hi! I'm your site setup assistant. I'll ask one question at a time. First, what's your email address and a password you'd like to use for your owner account? (You can put them on one line like: you@company.com / MySecurePass1)",
      );
    case 'account': {
      const emailMatch = input.match(/[\w.+-]+@[\w.-]+\.\w+/);
      const passMatch = input.split(/[/,]/).map((s) => s.trim()).filter(Boolean);
      if (emailMatch) next.email = emailMatch[0];
      if (passMatch.length >= 2) next.password = passMatch[1];
      if (!next.email || !next.password) {
        return {
          assistantMessage:
            'I need both an email and a password. Example: jane@acme.co.za / MySecurePass1',
          state: next,
        };
      }
      return advance('company_name', `Great! What is your company or shop name?`);
    }
    case 'company_name':
      next.companyName = input || 'My Company';
      return advance(
        'what_you_sell',
        `Love it — ${next.companyName}. In one sentence, what do you sell or offer?`
      );
    case 'what_you_sell':
      next.whatYouSell = input;
      next.description = input;
      next.products = suggestProducts(input);
      return advance(
        'address',
        'Where are you based? (Street, city, country is enough.)'
      );
    case 'address':
      next.addressLine = input;
      return advance(
        'contact',
        'What contact email and phone should customers see? (e.g. hello@shop.com, +27 11 123 4567)'
      );
    case 'contact': {
      const email = input.match(/[\w.+-]+@[\w.-]+\.\w+/);
      const phone = input.match(/\+?\d[\d\s()-]{7,}/);
      if (email) next.contactEmail = email[0];
      if (phone) next.contactPhone = phone[0].trim();
      if (!next.contactEmail) next.contactEmail = next.email;
      return advance(
        'social',
        'Any social links? Paste Facebook, Instagram, or type "skip".'
      );
    }
    case 'social':
      if (!/^\s*skip/i.test(input)) {
        next.social = {
          ...(input.match(/facebook\.com/i) ? { facebook: input } : {}),
          ...(input.match(/instagram\.com/i) ? { instagram: input } : {}),
          ...(input.match(/linkedin\.com/i) ? { linkedin: input } : {}),
        };
      }
      return advance(
        'brand_colors',
        'Pick a brand colour as hex (e.g. #2563EB) or describe it (blue, green, warm orange).',
        ['#2563EB', '#059669', '#D97706', '#7C3AED']
      );
    case 'brand_colors': {
      const hex = input.match(/#[0-9A-Fa-f]{6}/);
      if (hex) next.brandColor = hex[0];
      else if (/green/i.test(input)) next.brandColor = '#059669';
      else if (/orange|warm/i.test(input)) next.brandColor = '#D97706';
      else if (/purple/i.test(input)) next.brandColor = '#7C3AED';
      else next.brandColor = '#2563EB';
      next.secondaryColor = '#111827';
      return advance(
        'logo',
        'Optional: paste or describe your logo, or type "skip" for now.'
      );
    }
    case 'logo':
      if (!/^\s*skip/i.test(input) && input.startsWith('data:image')) {
        next.logoDataUrl = input;
      }
      next.layoutOptionsOffered = ['modern', 'classic', 'minimal'];
      return advance(
        'layout',
        `Choose a layout:\n1) ${LAYOUT_BLURBS.modern}\n2) ${LAYOUT_BLURBS.classic}\n3) ${LAYOUT_BLURBS.minimal}\nReply with 1, 2, or 3 (or the layout name).`,
        ['1', '2', '3', 'modern', 'classic', 'minimal']
      );
    case 'layout': {
      const pick =
        input === '2' || /classic/i.test(input)
          ? 'classic'
          : input === '3' || /minimal/i.test(input)
            ? 'minimal'
            : 'modern';
      next.layout = pick as StoreLayoutId;
      const draft = next.products[0];
      return advance(
        'products',
        `I suggested a product: **${draft?.name}** — ${draft?.description} at R${draft?.price}. Reply "yes" to keep it, or send name, description, and price to replace it.`
      );
    }
    case 'products': {
      const current = next.products.find((p) => !p.confirmed) || next.products[0];
      if (!current) {
        return advance('review', 'No products yet — we can add them on the review screen.');
      }
      if (/^yes\b/i.test(input) || /^ok\b/i.test(input)) {
        current.confirmed = true;
      } else {
        const price = parsePrice(input);
        const parts = input.split(/[-–—,]/).map((s) => s.trim());
        current.name = parts[0] || current.name;
        if (parts[1]) current.description = parts[1];
        if (price) current.price = price;
        current.confirmed = true;
      }
      const pending = next.products.filter((p) => !p.confirmed);
      if (pending.length > 0) {
        const p = pending[0];
        return {
          assistantMessage: `Next product: **${p.name}** (${p.description}) at R${p.price}. "yes" or edit?`,
          state: next,
          quickReplies: ['yes'],
        };
      }
      next.aboutContent = next.description;
      return advance(
        'review',
        "You're all set for review! Open the review panel on the right, tweak anything, then press **Launch my site** when you're happy."
      );
    }
  case 'review':
      return {
        assistantMessage:
          'Use the review panel to edit details, then click **Launch my site** to register, create products, and deploy.',
        state: next,
      };
    default:
      return {
        assistantMessage: 'Tell me what you would like to change.',
        state: next,
      };
  }
}