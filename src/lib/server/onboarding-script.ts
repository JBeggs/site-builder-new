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
import {
  appendOptionsToMessage,
  onboardingOptionsForPhase,
  normalizeOnboardingQuickReply,
} from '@/lib/onboarding/onboarding-options';
import { extractEmail, interpretQuickReply } from '@/lib/onboarding/onboarding-quick-reply-intent';
import { messageForQuickReplyIntent } from '@/lib/onboarding/onboarding-quick-reply-messages';
import type { AddressCollectField } from '@/lib/onboarding/types';
import {
  applyAddressInput,
  formatAddressLine,
  isAddressComplete,
  nextAddressField,
} from '@/lib/onboarding/onboarding-address';
import { isContactComplete, isUseOwnerEmailContactIntent } from '@/lib/onboarding/onboarding-contact';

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

function scriptedLang(state: OnboardingState): 'en' | 'af' | 'zu' {
  const lang = state.chatLanguage || 'en';
  return SCRIPTED_CHAT_LANGS.has(lang) ? (lang as 'en' | 'af' | 'zu') : 'en';
}

function addressPrompt(lang: 'en' | 'af' | 'zu', field?: AddressCollectField): string {
  if (!field) return uiString(lang, 'addressIntroPrompt');
  if (field === 'street') return uiString(lang, 'addressStreetPrompt');
  if (field === 'suburb') return uiString(lang, 'addressSuburbPrompt');
  if (field === 'city') return uiString(lang, 'addressCityPrompt');
  return uiString(lang, 'addressPostalPrompt');
}

function typedIntentReply(
  raw: string,
  phase: OnboardingState['phase'],
  state: OnboardingState
): { assistantMessage: string; quickReplies: string[]; state: OnboardingState } | null {
  if (!raw.trim()) return null;
  const intent = interpretQuickReply(raw, phase, state);
  if (intent.kind === 'ask_typed' || intent.kind === 'example_email') {
    return {
      assistantMessage: messageForQuickReplyIntent(intent, state.chatLanguage),
      quickReplies: [],
      state,
    };
  }
  return null;
}

export { ONBOARDING_LANGUAGE_PROMPT, languageQuickReplyLabels as languageQuickReplies };

export function runScriptedOnboardingTurn(
  messages: ChatMessage[],
  state: OnboardingState = emptyOnboardingState()
): { assistantMessage: string; state: OnboardingState; quickReplies?: string[] } {
  const input = lastUserMessage(messages);
  const next = resolvePhaseFromAnswers({ ...state, products: [...state.products] });

  if (!messages.length && next.phase === 'language') {
    const opts = onboardingOptionsForPhase('language', next);
    return {
      assistantMessage: appendOptionsToMessage(ONBOARDING_LANGUAGE_PROMPT, 'language', next),
      quickReplies: opts.options,
      state: next,
    };
  }

  const rawInput = input;
  const normalizedInput = input
    ? normalizeOnboardingQuickReply(input, next.phase)
    : input;

  const advance = (
    phase: OnboardingState['phase'],
    assistantMessage: string,
    quickReplies?: string[]
  ) => {
    next.phase = phase;
    const opts = onboardingOptionsForPhase(phase, next);
    return {
      assistantMessage: appendOptionsToMessage(
        assistantMessage,
        phase,
        next
      ),
      state: next,
      quickReplies: quickReplies ?? opts.options,
    };
  };

  switch (next.phase) {
    case 'language': {
      if (next.awaitingLanguageName && input) {
        next.chatLanguage = 'other';
        next.chatLanguageCustom = input.trim();
        next.awaitingLanguageName = false;
      } else {
        const pick = LANGUAGE_OPTIONS.find(
          (l) =>
            input.toLowerCase() === l.label.toLowerCase() ||
            input.toLowerCase() === l.code ||
            (l.code !== 'other' && input.toLowerCase().includes(l.label.toLowerCase()))
        );
        if (pick?.code === 'other') {
          next.awaitingLanguageName = true;
          return {
            assistantMessage: 'Which language would you like? Type its name (e.g. Portuguese, French).',
            quickReplies: [],
            state: { ...next, chatLanguage: undefined },
          };
        }
        if (pick) {
          next.chatLanguage = pick.code;
          next.awaitingLanguageName = false;
        } else if (input) {
          return {
            assistantMessage: appendOptionsToMessage(
              'Please tap a language button first — we need your chat language before other questions.',
              'language',
              next
            ),
            quickReplies: languageQuickReplyLabels(),
            state: { ...next, chatLanguage: undefined, awaitingLanguageName: false },
          };
        }
      }
      if (!next.chatLanguage) {
        return {
          assistantMessage: appendOptionsToMessage(
            ONBOARDING_LANGUAGE_PROMPT,
            'language',
            next
          ),
          quickReplies: languageQuickReplyLabels(),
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
      return advance('account_email', uiString(langCode, 'accountEmailPrompt'));
    }
    case 'account_email': {
      const langCode = scriptedLang(next);
      if (rawInput) {
        const intent = interpretQuickReply(rawInput, 'account_email', next);
        if (intent.kind === 'ask_typed' || intent.kind === 'example_email') {
          return {
            assistantMessage: messageForQuickReplyIntent(intent, next.chatLanguage),
            quickReplies: [],
            state: next,
          };
        }
        if (intent.kind === 'value') {
          next.email = intent.value;
          return advance('account_password', uiString(langCode, 'accountPasswordPrompt'));
        }
        const loose = extractEmail(rawInput);
        if (loose) {
          next.email = loose;
          return advance('account_password', uiString(langCode, 'accountPasswordPrompt'));
        }
        return {
          assistantMessage: uiString(langCode, 'ownerEmailInvalid'),
          quickReplies: [],
          state: next,
        };
      }
      const opts = onboardingOptionsForPhase('account_email', next);
      return {
        assistantMessage: uiString(langCode, 'accountEmailPrompt'),
        quickReplies: opts.options,
        state: next,
      };
    }
    case 'account_password': {
      const langCode = SCRIPTED_CHAT_LANGS.has(next.chatLanguage || '') ? next.chatLanguage! : 'en';
      if (next.password) {
        return advance(
          'company_name',
          `${uiString(langCode, 'passwordSaved')}. What is your company or shop name?`
        );
      }
      return {
        assistantMessage: uiString(langCode, 'accountPasswordPrompt'),
        quickReplies: [],
        state: next,
      };
    }
    case 'company_name': {
      if (rawInput) {
        const followUp = typedIntentReply(rawInput, 'company_name', next);
        if (followUp) return followUp;
        const intent = interpretQuickReply(rawInput, 'company_name', next);
        if (intent.kind === 'value' && intent.value.trim()) {
          next.companyName = intent.value.trim();
        }
      }
      if (!next.companyName) {
        const opts = onboardingOptionsForPhase('company_name', next);
        return {
          assistantMessage: 'What is your company or shop name?',
          quickReplies: opts.options,
          state: next,
        };
      }
      return advance(
        'what_you_sell',
        `Love it — ${next.companyName}. What type of business is this?`
      );
    }
    case 'what_you_sell': {
      if (rawInput) {
        const followUp = typedIntentReply(rawInput, 'what_you_sell', next);
        if (followUp) return followUp;
        const intent = interpretQuickReply(rawInput, 'what_you_sell', next);
        if (intent.kind === 'value' && intent.value.trim()) {
          next.whatYouSell = intent.value.trim();
        }
      }
      if (!next.whatYouSell) {
        const opts = onboardingOptionsForPhase('what_you_sell', next);
        return {
          assistantMessage: 'What do you sell or offer?',
          quickReplies: opts.options,
          state: next,
        };
      }
      next.description = next.whatYouSell;
      next.products = suggestProducts(next.whatYouSell);
      const langAfterSell = scriptedLang(next);
      return advance('address', uiString(langAfterSell, 'addressIntroPrompt'));
    }
    case 'address': {
      const langCode = scriptedLang(next);
      const parts = { ...(next.addressParts ?? {}) };

      if (rawInput) {
        const intent = interpretQuickReply(rawInput, 'address', next);
        if (intent.kind === 'value' && intent.value === '__online_only__') {
          parts.onlineOnly = true;
          next.addressParts = parts;
          next.addressLine = formatAddressLine(parts);
          next.addressCollectField = undefined;
          return advance('contact', uiString(langCode, 'contactIntroPrompt'));
        }
        if (intent.kind === 'value' && intent.value === '__skip_field__') {
          if (next.addressCollectField === 'suburb') parts.suburbSkipped = true;
          if (next.addressCollectField === 'postal') parts.postalSkipped = true;
        } else {
          const merged = applyAddressInput(parts, rawInput, next.addressCollectField);
          Object.assign(parts, merged);
        }
        next.addressParts = parts;
      }

      if (isAddressComplete({ addressParts: parts, addressLine: next.addressLine })) {
        if (!next.addressLine) next.addressLine = formatAddressLine(parts);
        next.addressCollectField = undefined;
        return advance('contact', uiString(langCode, 'contactIntroPrompt'));
      }

      const missing = nextAddressField(parts);
      if (!missing) {
        next.addressLine = formatAddressLine(parts);
        next.addressCollectField = undefined;
        return advance('contact', uiString(langCode, 'contactIntroPrompt'));
      }

      const firstAddressTurn =
        !rawInput &&
        !parts.street &&
        !parts.city &&
        !parts.onlineOnly &&
        !parts.suburb &&
        !parts.postalCode;
      if (firstAddressTurn) {
        const introOpts = onboardingOptionsForPhase('address', next);
        return {
          assistantMessage: uiString(langCode, 'addressIntroPrompt'),
          quickReplies: introOpts.options,
          state: { ...next, addressParts: parts },
        };
      }

      next.addressCollectField = missing;
      const opts = onboardingOptionsForPhase('address', next);
      return {
        assistantMessage: addressPrompt(langCode, missing),
        quickReplies: opts.options,
        state: next,
      };
    }
    case 'contact': {
      const langCode = scriptedLang(next);
      const intent = rawInput ? interpretQuickReply(rawInput, 'contact', next) : null;

      if (rawInput && intent?.kind === 'value' && intent.value === '__use_owner_email__') {
        next.contactEmail = next.email;
        next.contactCollectField = 'phone';
      } else if (rawInput && intent?.kind === 'value' && intent.value === '__contact_skip__') {
        if (next.contactCollectField === 'phone') {
          next.contactPhoneSkipped = true;
        } else {
          next.contactStepSkipped = true;
          if (next.email && !next.contactEmail) next.contactEmail = next.email;
        }
      } else if (rawInput) {
        const text = normalizedInput || rawInput;
        const email = text.match(/[\w.+-]+@[\w.-]+\.\w+/);
        const phone = text.match(/\+?\d[\d\s()-]{7,}/);
        if (isUseOwnerEmailContactIntent(text, next.email)) {
          next.contactEmail = next.email;
          next.contactCollectField = 'phone';
        } else {
          if (email && !next.contactEmail) next.contactEmail = email[0];
          if (phone) next.contactPhone = phone[0].trim();
          if (next.contactEmail && !next.contactPhone && !phone && !next.contactCollectField) {
            next.contactCollectField = 'phone';
          }
        }
      }

      if (isContactComplete(next)) {
        next.contactCollectField = undefined;
        return advance('social', 'Any social links to show on your site?');
      }

      const opts = onboardingOptionsForPhase('contact', next);
      if (next.contactCollectField === 'phone' || (next.contactEmail && !next.contactPhone && !next.contactPhoneSkipped)) {
        if (!next.contactCollectField) next.contactCollectField = 'phone';
        const phoneOpts = onboardingOptionsForPhase('contact', next);
        return {
          assistantMessage: uiString(langCode, 'contactPhonePrompt'),
          quickReplies: phoneOpts.options,
          state: next,
        };
      }
      return {
        assistantMessage: uiString(langCode, 'contactIntroPrompt'),
        quickReplies: opts.options,
        state: next,
      };
    }
    case 'social': {
      const langCode = scriptedLang(next);
      if (rawInput) {
        const followUp = typedIntentReply(rawInput, 'social', next);
        if (followUp) {
          if (/facebook/i.test(rawInput)) next.socialAwaitingLink = 'facebook';
          if (/instagram/i.test(rawInput)) next.socialAwaitingLink = 'instagram';
          return { ...followUp, state: next, quickReplies: [] };
        }
      }
      const text = (normalizedInput || rawInput).trim();
      if (next.socialAwaitingLink && text && /^https?:\/\//i.test(text)) {
        next.social = {
          ...next.social,
          ...(next.socialAwaitingLink === 'facebook' ? { facebook: text } : {}),
          ...(next.socialAwaitingLink === 'instagram' ? { instagram: text } : {}),
        };
        next.socialAwaitingLink = undefined;
        return advance('brand_colors', 'Pick a brand colour for your storefront.');
      }
      if (/^\s*skip\b/i.test(text) || text === 'skip') {
        next.socialAwaitingLink = undefined;
        return advance('brand_colors', 'Pick a brand colour for your storefront.');
      }
      if (text && !next.socialAwaitingLink && /^https?:\/\//i.test(text)) {
        next.social = {
          ...(text.match(/facebook\.com/i) ? { facebook: text } : {}),
          ...(text.match(/instagram\.com/i) ? { instagram: text } : {}),
          ...(text.match(/linkedin\.com/i) ? { linkedin: text } : {}),
        };
        return advance('brand_colors', 'Pick a brand colour for your storefront.');
      }
      const opts = onboardingOptionsForPhase('social', next);
      return {
        assistantMessage: next.socialAwaitingLink
          ? uiString(langCode, 'socialUrlPrompt')
          : 'Any social links to show on your site?',
        quickReplies: next.socialAwaitingLink ? [] : opts.options,
        state: next,
      };
    }
    case 'brand_colors': {
      if (rawInput) {
        const followUp = typedIntentReply(rawInput, 'brand_colors', next);
        if (followUp) return followUp;
      }
      const text = normalizedInput || rawInput;
      const hex = text.match(/#[0-9A-Fa-f]{6}/);
      if (hex) next.brandColor = hex[0];
      else if (/green/i.test(text)) next.brandColor = '#059669';
      else if (/orange|amber|warm/i.test(text)) next.brandColor = '#D97706';
      else if (/purple/i.test(text)) next.brandColor = '#7C3AED';
      else if (/rose|red/i.test(text)) next.brandColor = '#E11D48';
      else if (/indigo|blue/i.test(text)) next.brandColor = '#4F46E5';
      else if (!text) {
        const opts = onboardingOptionsForPhase('brand_colors', next);
        return {
          assistantMessage: 'Pick a brand colour.',
          quickReplies: opts.options,
          state: next,
        };
      } else if (!next.brandColor) next.brandColor = '#4F46E5';
      next.secondaryColor = '#111827';
      return advance('logo', 'Logo optional — skip or describe for now.');
    }
    case 'logo': {
      if (rawInput) {
        const followUp = typedIntentReply(rawInput, 'logo', next);
        if (followUp) return followUp;
      }
      const text = normalizedInput || rawInput;
      if (!/^\s*skip/i.test(text) && text?.startsWith('data:image')) {
        next.logoDataUrl = text;
      }
      next.layoutOptionsOffered = ['modern', 'classic', 'minimal', 'bold'];
      return advance(
        'layout',
        `Choose a layout:\n${LAYOUT_BLURBS.modern}\n${LAYOUT_BLURBS.classic}\n${LAYOUT_BLURBS.minimal}\n${LAYOUT_BLURBS.bold}`
      );
    }
    case 'layout': {
      const text = (normalizedInput || rawInput).toLowerCase();
      const pick =
        text === '2' || /classic/.test(text)
          ? 'classic'
          : text === '3' || /minimal/.test(text)
            ? 'minimal'
            : /bold/.test(text)
              ? 'bold'
              : 'modern';
      next.layout = pick as StoreLayoutId;
      const draft = next.products[0];
      return advance(
        'products',
        `I suggested a product: **${draft?.name}** — ${draft?.description} at R${draft?.price}. Keep it or edit?`
      );
    }
    case 'products': {
      const text = normalizedInput || rawInput;
      const current = next.products.find((p) => !p.confirmed) || next.products[0];
      if (!current) {
        return advance('review', 'No products yet — you can add more on the review screen.');
      }
      if (/^yes\b/i.test(text) || /^ok\b/i.test(text) || /add another later/i.test(text)) {
        current.confirmed = true;
      } else if (/^edit/i.test(text)) {
        const opts = onboardingOptionsForPhase('products', next);
        return {
          assistantMessage: appendOptionsToMessage(
            `Edit **${current.name}**: send name, description, price.`,
            'products',
            next
          ),
          quickReplies: opts.options,
          state: next,
        };
      } else if (text) {
        const price = parsePrice(text);
        const parts = text.split(/[-–—,]/).map((s) => s.trim());
        current.name = parts[0] || current.name;
        if (parts[1]) current.description = parts[1];
        if (price) current.price = price;
        current.confirmed = true;
      } else {
        const opts = onboardingOptionsForPhase('products', next);
        return {
          assistantMessage: appendOptionsToMessage(
            `Product: **${current.name}** at R${current.price}.`,
            'products',
            next
          ),
          quickReplies: opts.options,
          state: next,
        };
      }
      const pending = next.products.filter((p) => !p.confirmed);
      if (pending.length > 0) {
        const p = pending[0];
        const opts = onboardingOptionsForPhase('products', next);
        return {
          assistantMessage: appendOptionsToMessage(
            `Next product: **${p.name}** (${p.description}) at R${p.price}.`,
            'products',
            next
          ),
          state: next,
          quickReplies: opts.options,
        };
      }
      next.aboutContent = next.description;
      return advance(
        'review',
        "You're all set! Open the review panel, tweak anything, then launch."
      );
    }
  case 'review': {
      if (/go to review/i.test(rawInput)) {
        const opts = onboardingOptionsForPhase('review', next);
        return {
          assistantMessage: appendOptionsToMessage(
            'Use the review panel on the right, then launch when ready.',
            'review',
            next
          ),
          quickReplies: opts.options,
          state: next,
        };
      }
      const opts = onboardingOptionsForPhase('review', next);
      return {
        assistantMessage: appendOptionsToMessage(
          'Use the review panel to edit details, then click **Launch my site**.',
          'review',
          next
        ),
        quickReplies: opts.options,
        state: next,
      };
    }
    default:
      return {
        assistantMessage: 'Tell me what you would like to change.',
        state: next,
      };
  }
}