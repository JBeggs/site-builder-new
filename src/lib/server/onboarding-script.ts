import { randomUUID } from 'crypto';
import type { ChatMessage } from '@/lib/onboarding/types';
import {
  emptyOnboardingState,
  type OnboardingState,
} from '@/lib/onboarding/types';
import type { StoreLayoutId } from '@/lib/site-config';
import { HOMEPAGE_LAYOUTS, parseLayoutChoice } from '@/config/store-layout-catalog';
import {
  applyContextInput,
  contextPrompt,
  isBusinessContextComplete,
  nextContextField,
  CONTEXT_SKIP,
  type ContextCollectField,
} from '@/lib/onboarding/onboarding-context';
import {
  applyPageHeroDraft,
  isPageContentComplete,
  nextPageContentKey,
  pageContentPrompt,
  PAGE_CONTENT_SKIP,
  PAGE_CONTENT_WRITE,
  parsePageContentTriple,
} from '@/lib/onboarding/onboarding-page-content';
import { LANGUAGE_OPTIONS } from '@/lib/i18n/onboarding-languages';
import {
  languageQuickReplyLabels,
  ONBOARDING_LANGUAGE_PROMPT,
} from '@/lib/onboarding/opening-turn';
import { uiString } from '@/lib/i18n/onboarding-ui';
import {
  asScriptedChatLang,
  isScriptedChatLang,
  type ScriptedChatLang,
} from '@/lib/i18n/scripted-chat-lang';
import { aiConfigured } from './ai-client';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import {
  appendOptionsToMessage,
  onboardingOptionsForPhase,
  normalizeOnboardingQuickReply,
} from '@/lib/onboarding/onboarding-options';
import { interpretQuickReply } from '@/lib/onboarding/onboarding-quick-reply-intent';
import {
  parseEmailInput,
  parseHttpUrlInput,
  parseSaPhoneInput,
} from '@/lib/onboarding/onboarding-field-validation';
import { messageForQuickReplyIntent } from '@/lib/onboarding/onboarding-quick-reply-messages';
import type { AddressCollectField } from '@/lib/onboarding/types';
import {
  applyAddressInput,
  formatAddressLine,
  isAddressComplete,
  nextAddressField,
} from '@/lib/onboarding/onboarding-address';
import { isContactComplete, isUseOwnerEmailContactIntent } from '@/lib/onboarding/onboarding-contact';
import {
  beginFeatureConsentIntro,
  nextFeatureConsentPrompt,
  parseFeatureConsentReply,
} from '@/lib/commerce/feature-consent';
import { featureConsentPromptForState } from '@/lib/i18n/feature-consent-copy';
import {
  buildDescriptionDraft,
  draftProductFromState,
  finalizeDraftAsProduct,
  isProductsPhaseComplete,
  isServiceOffering,
  onboardingProductLimitMessage,
} from '@/lib/onboarding/onboarding-products';
import {
  isAddAnotherProductIntent,
  isAddLaterIntent,
  isUseDraftDescriptionIntent,
  isOnboardingSkipIntent,
  isPageContentSkipIntent,
  isPageContentWriteIntent,
} from '@/lib/onboarding/onboarding-intent-resolve';
import {
  applyBrandColorsFromMessage,
  BRAND_COLORS_CONTINUE,
  BRAND_COLORS_UNDO,
  LAYOUT_CONTINUE,
  LAYOUT_UNDO,
  snapshotBrandColors,
} from '@/lib/onboarding/brand-colors-protocol';
import {
  applyNewsBusinessSelection,
  isNewsSite,
} from '@/lib/onboarding/onboarding-news';
import {
  appendPricingIntroOnce,
  formatPaidExtrasSummary,
  imageGenerationPricingNote,
  recordPaidExtra,
  reviewFeatureToPricingId,
} from '@/lib/onboarding/onboarding-pricing';
import {
  advanceToAnswerReviewBody,
  assistantMessage,
  businessContextIntroMessage,
  imageKindLabel,
  layoutPickerBody,
  paymentsProviderPromptLocalized,
} from '@/lib/i18n/onboarding-assistant-copy';
import { localizeOnboardingOptions } from '@/lib/i18n/onboarding-option-copy';
import type { ProductCollectStep } from '@/lib/onboarding/types';
import {
  shouldIgnoreForSlotFilling,
  slotFillingUserInput,
} from '@/lib/onboarding/onboarding-slot-input';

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

function scriptedLang(state: OnboardingState): ScriptedChatLang {
  return asScriptedChatLang(state.chatLanguage);
}

function beginFeatureConsentMessage(state: OnboardingState): string {
  const id = nextFeatureConsentPrompt(state);
  const lang = scriptedLang(state);
  if (!id) return beginFeatureConsentIntro(lang);
  return `${beginFeatureConsentIntro(lang)}\n\n${featureConsentAssistantMessage(state, id)}`;
}

function featureConsentAssistantMessage(
  state: OnboardingState,
  id: NonNullable<ReturnType<typeof nextFeatureConsentPrompt>>
): string {
  return featureConsentPromptForState(scriptedLang(state), id);
}

function advanceToAnswerReview(
  advance: (
    phase: OnboardingState['phase'],
    assistantMessage: string,
    quickReplies?: string[]
  ) => { assistantMessage: string; state: OnboardingState; quickReplies?: string[] },
  message: string,
  lang: ScriptedChatLang
) {
  return advance('answer_review', advanceToAnswerReviewBody(lang, message));
}

function addressPrompt(lang: ScriptedChatLang, field?: AddressCollectField): string {
  if (!field) return uiString(lang, 'addressIntroPrompt');
  if (field === 'street') return uiString(lang, 'addressStreetPrompt');
  if (field === 'suburb') return uiString(lang, 'addressSuburbPrompt');
  if (field === 'city') return uiString(lang, 'addressCityPrompt');
  return uiString(lang, 'addressPostalPrompt');
}

function productStepPrompt(lang: ScriptedChatLang, state: OnboardingState, step: ProductCollectStep): string {
  const svc = isServiceOffering(state);
  switch (step) {
    case 'intro':
      return uiString(lang, svc ? 'productsIntroServicesPrompt' : 'productsIntroPrompt');
    case 'name':
      return uiString(lang, svc ? 'productsNameServicesPrompt' : 'productsNamePrompt');
    case 'price':
      return uiString(lang, 'productsPricePrompt');
    case 'description':
      return uiString(lang, 'productsDescriptionPrompt');
    case 'description_confirm': {
      const draft = state.productDraft?.descriptionDraft || '';
      return `${uiString(lang, 'productsDescriptionConfirmPrompt')}\n\n${draft}`;
    }
    case 'photo':
      return uiString(lang, 'productsPhotoPrompt');
    case 'stock':
      return uiString(lang, 'productsStockPrompt');
    case 'after_item':
      return uiString(lang, 'productsAfterItemPrompt');
    default:
      return uiString(lang, 'productsIntroPrompt');
  }
}

function syncAboutFromPageContent(state: OnboardingState): void {
  const intro = state.pageContent?.about?.intro;
  if (intro) state.aboutContent = intro;
}

function afterLayoutContentPhase(
  next: OnboardingState,
  langCode: ScriptedChatLang,
  advance: (
    phase: OnboardingState['phase'],
    assistantMessage: string,
    quickReplies?: string[]
  ) => { assistantMessage: string; state: OnboardingState; quickReplies?: string[] }
) {
  syncAboutFromPageContent(next);
  if (isNewsSite(next)) {
    next.productsSkipped = true;
    const summary = formatPaidExtrasSummary(next);
    const msg = summary
      ? assistantMessage(langCode, 'newsroomReadyWithExtras', { extras: summary })
      : assistantMessage(langCode, 'newsroomReady');
    return advance('feature_consent', `${msg}\n\n${beginFeatureConsentMessage(next)}`);
  }
  next.productCollectStep = 'intro';
  next.phase = 'products';
  const introOpts = onboardingOptionsForPhase('products', next);
  return {
    assistantMessage: productStepPrompt(langCode, next, 'intro'),
    quickReplies: introOpts.options,
    state: next,
  };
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
): {
  assistantMessage: string;
  state: OnboardingState;
  quickReplies?: string[];
  embedPricingPlans?: boolean;
} {
  const input = lastUserMessage(messages);
  let next = resolvePhaseFromAnswers({ ...state, products: [...state.products] });

  if (!messages.length && next.phase === 'language') {
    const opts = onboardingOptionsForPhase('language', next);
    return {
      assistantMessage: appendOptionsToMessage(ONBOARDING_LANGUAGE_PROMPT, 'language', next),
      quickReplies: opts.options,
      state: next,
    };
  }

  const rawInput = input;
  const slotInput = slotFillingUserInput(rawInput, next);
  const normalizedInput = slotInput
    ? normalizeOnboardingQuickReply(slotInput, next.phase, next.chatLanguage)
    : '';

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

  if (
    next.password &&
    !next.companyName &&
    shouldIgnoreForSlotFilling(rawInput, next)
  ) {
    const langCode = scriptedLang(next);
    return advance(
      'company_name',
      assistantMessage(langCode, 'passwordSavedCompanyName')
    );
  }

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
            assistantMessage: assistantMessage('en', 'languageOtherPrompt'),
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
              assistantMessage(next.chatLanguage, 'languageTapFirst'),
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
      if (!isScriptedChatLang(lang) && !aiConfigured()) {
        return {
          assistantMessage: uiString(
            isScriptedChatLang(lang) ? lang : 'en',
            'moreLanguagesNeedAi'
          ),
          quickReplies: languageQuickReplyLabels(),
          state: { ...next, chatLanguage: undefined },
        };
      }
      const langCode = isScriptedChatLang(lang) ? lang : asScriptedChatLang('en');
      const turned = advance('account_email', uiString(langCode, 'accountEmailPrompt'));
      const withIntro = appendPricingIntroOnce(turned.assistantMessage, turned.state);
      return {
        ...turned,
        assistantMessage: withIntro.text,
        state: withIntro.state,
        embedPricingPlans: withIntro.embedPricingPlans,
      };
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
        if (intent.kind === 'invalid') {
          const opts = onboardingOptionsForPhase('account_email', next);
          return {
            assistantMessage: messageForQuickReplyIntent(intent, next.chatLanguage),
            quickReplies: opts.options,
            state: next,
          };
        }
        if (intent.kind === 'value') {
          const parsed = parseEmailInput(intent.value);
          if (!parsed.ok) {
            const opts = onboardingOptionsForPhase('account_email', next);
            return {
              assistantMessage: messageForQuickReplyIntent(
                { kind: 'invalid', reason: 'email' },
                next.chatLanguage
              ),
              quickReplies: opts.options,
              state: next,
            };
          }
          next.email = parsed.value;
          return advance('account_password', uiString(langCode, 'accountPasswordPrompt'));
        }
      }
      const opts = onboardingOptionsForPhase('account_email', next);
      return {
        assistantMessage: uiString(langCode, 'accountEmailPrompt'),
        quickReplies: opts.options,
        state: next,
      };
    }
    case 'account_password': {
      const langCode = scriptedLang(next);
      if (next.password) {
        return advance(
          'company_name',
          `${uiString(langCode, 'passwordSaved')}. ${assistantMessage(langCode, 'companyNamePrompt')}`
        );
      }
      return {
        assistantMessage: uiString(langCode, 'accountPasswordPrompt'),
        quickReplies: [],
        state: next,
      };
    }
    case 'company_name': {
      const langCode = scriptedLang(next);
      if (slotInput) {
        const followUp = typedIntentReply(slotInput, 'company_name', next);
        if (followUp) return followUp;
        const intent = interpretQuickReply(slotInput, 'company_name', next);
        if (intent.kind === 'value' && intent.value.trim()) {
          next.companyName = intent.value.trim();
        }
      }
      if (!next.companyName) {
        const opts = onboardingOptionsForPhase('company_name', next);
        return {
          assistantMessage: assistantMessage(langCode, 'companyNamePrompt'),
          quickReplies: opts.options,
          state: next,
        };
      }
      return advance(
        'what_you_sell',
        assistantMessage(scriptedLang(next), 'loveItBusinessType', { name: next.companyName })
      );
    }
    case 'what_you_sell': {
      if (slotInput) {
        const followUp = typedIntentReply(slotInput, 'what_you_sell', next);
        if (followUp) return followUp;
        const intent = interpretQuickReply(slotInput, 'what_you_sell', next);
        if (intent.kind === 'value' && intent.value.trim()) {
          next.whatYouSell = intent.value.trim();
          next = applyNewsBusinessSelection(next);
        }
      }
      if (!next.whatYouSell) {
        const opts = onboardingOptionsForPhase('what_you_sell', next);
        return {
          assistantMessage: assistantMessage(scriptedLang(next), 'whatTypeSite'),
          quickReplies: opts.options,
          state: next,
        };
      }
      next = applyNewsBusinessSelection(next);
      next.description = next.whatYouSell;
      const langAfterSell = scriptedLang(next);
      next.contextCollectField = nextContextField(next) || 'target_customers';
      const field = next.contextCollectField as ContextCollectField;
      return advance(
        'business_context',
        businessContextIntroMessage(langAfterSell, contextPrompt(field, langAfterSell))
      );
    }
    case 'business_context': {
      const langCode = scriptedLang(next);
      const field = (next.contextCollectField as ContextCollectField) || nextContextField(next) || 'target_customers';
      if (!slotInput) {
        next.contextCollectField = field;
        const opts = onboardingOptionsForPhase('business_context', next);
        return {
          assistantMessage: contextPrompt(field, langCode),
          quickReplies: opts.options,
          state: next,
        };
      }
      if (slotInput && field) {
        if (field === 'social' && !isOnboardingSkipIntent(slotInput, next.chatLanguage)) {
          const url = parseHttpUrlInput(slotInput);
          if (!url.ok) {
            return {
              assistantMessage: messageForQuickReplyIntent(
                { kind: 'invalid', reason: 'url' },
                next.chatLanguage
              ),
              quickReplies: onboardingOptionsForPhase('business_context', next).options,
              state: next,
            };
          }
          next = applyContextInput(next, field, url.value);
        } else {
          next = applyContextInput(next, field, slotInput);
        }
        next.contextCollectField = nextContextField(next) || undefined;
      }
      if (!isBusinessContextComplete(next)) {
        const nextField = nextContextField(next);
        if (!nextField) {
          next.contextCollectField = undefined;
        } else {
          next.contextCollectField = nextField;
          const opts = onboardingOptionsForPhase('business_context', next);
          return {
            assistantMessage: contextPrompt(nextField, langCode),
            quickReplies: opts.options,
            state: next,
          };
        }
      }
      next.contextCollectField = undefined;
      if (isNewsSite(next)) {
        const { state: withPlan, mention } = recordPaidExtra(next, 'plan_news');
        next = withPlan;
        const pub = next.companyName || 'your publication';
        const intro = mention
          ? assistantMessage(langCode, 'newsCoverageAreasWithPlan', {
              planMention: mention,
              name: pub,
            })
          : assistantMessage(langCode, 'newsCoverageAreas', { name: pub });
        return advance('news_coverage', intro);
      }
      return advance('address', uiString(langCode, 'addressIntroPrompt'));
    }
    case 'news_coverage': {
      if (slotInput) next.newsCoverageAreas = slotInput;
      if (!next.newsCoverageAreas) {
        return {
          assistantMessage: assistantMessage(scriptedLang(next), 'newsTownsPrompt'),
          quickReplies: [],
          state: next,
        };
      }
      return advance(
        'news_sections',
        assistantMessage(scriptedLang(next), 'newsSectionsPrompt')
      );
    }
    case 'news_sections': {
      if (slotInput) next.newsSectionsRaw = slotInput;
      if (!next.newsSectionsRaw) {
        return {
          assistantMessage: assistantMessage(scriptedLang(next), 'newsSectionsListPrompt'),
          quickReplies: [],
          state: next,
        };
      }
      return advance(
        'news_editors',
        assistantMessage(scriptedLang(next), 'newsEditorsPrompt')
      );
    }
    case 'news_editors': {
      if (slotInput) next.newsEditorsRaw = slotInput;
      if (!next.newsEditorsRaw) {
        return {
          assistantMessage: assistantMessage(scriptedLang(next), 'newsEditorsMinPrompt'),
          quickReplies: [],
          state: next,
        };
      }
      const langAfterNews = scriptedLang(next);
      return advance('address', uiString(langAfterNews, 'addressIntroPrompt'));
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
        const text = (normalizedInput || rawInput).trim();
        if (intent?.kind === 'invalid') {
          const field = next.contactCollectField === 'phone' ? 'phone' : 'email';
          return {
            assistantMessage: messageForQuickReplyIntent(
              { kind: 'invalid', reason: field },
              next.chatLanguage
            ),
            quickReplies: onboardingOptionsForPhase('contact', next).options,
            state: next,
          };
        }
        if (isUseOwnerEmailContactIntent(text, next.email)) {
          next.contactEmail = next.email;
          next.contactCollectField = 'phone';
        } else if (intent?.kind === 'value') {
          const emailParsed = parseEmailInput(text);
          const phoneParsed = parseSaPhoneInput(text);
          if (emailParsed.ok && !next.contactEmail) {
            next.contactEmail = emailParsed.value;
            if (!phoneParsed.ok) next.contactCollectField = 'phone';
          } else if (phoneParsed.ok) {
            next.contactPhone = phoneParsed.value;
          }
        }
      }

      if (isContactComplete(next)) {
        next.contactCollectField = undefined;
        return advance('brand_colors', assistantMessage(langCode, 'pickBrandColoursPicker'));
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
      const intent = text ? interpretQuickReply(text, 'social', next) : null;
      if (intent?.kind === 'invalid') {
        return {
          assistantMessage: messageForQuickReplyIntent(intent, next.chatLanguage),
          quickReplies: [],
          state: next,
        };
      }
      if (next.socialAwaitingLink && text) {
        const url = parseHttpUrlInput(text);
        if (url.ok) {
          next.social = {
            ...next.social,
            ...(next.socialAwaitingLink === 'facebook' ? { facebook: url.value } : {}),
            ...(next.socialAwaitingLink === 'instagram' ? { instagram: url.value } : {}),
          };
          next.socialAwaitingLink = undefined;
          return advance('brand_colors', assistantMessage(langCode, 'pickBrandColourStorefront'));
        }
        return {
          assistantMessage: messageForQuickReplyIntent(
            { kind: 'invalid', reason: 'url' },
            next.chatLanguage
          ),
          quickReplies: [],
          state: next,
        };
      }
      if (isOnboardingSkipIntent(text, next.chatLanguage) || text === 'skip') {
        next.socialAwaitingLink = undefined;
        return advance('brand_colors', assistantMessage(langCode, 'pickBrandColourStorefront'));
      }
      if (text && !next.socialAwaitingLink) {
        const url = parseHttpUrlInput(text);
        if (url.ok) {
          next.social = {
            ...(url.value.match(/facebook\.com/i) ? { facebook: url.value } : {}),
            ...(url.value.match(/instagram\.com/i) ? { instagram: url.value } : {}),
            ...(url.value.match(/linkedin\.com/i) ? { linkedin: url.value } : {}),
          };
          return advance('brand_colors', assistantMessage(langCode, 'pickBrandColourStorefront'));
        }
        if (text.length > 0) {
          return {
            assistantMessage: messageForQuickReplyIntent(
              { kind: 'invalid', reason: 'url' },
              next.chatLanguage
            ),
            quickReplies: onboardingOptionsForPhase('social', next).options,
            state: next,
          };
        }
      }
      const opts = onboardingOptionsForPhase('social', next);
      return {
        assistantMessage: next.socialAwaitingLink
          ? uiString(langCode, 'socialUrlPrompt')
          : assistantMessage(langCode, 'socialLinksIntro'),
        quickReplies: next.socialAwaitingLink ? [] : opts.options,
        state: next,
      };
    }
    case 'brand_colors': {
      const langCode = scriptedLang(next);
      if (rawInput) {
        const followUp = typedIntentReply(rawInput, 'brand_colors', next);
        if (followUp) return followUp;
      }
      const text = (normalizedInput || rawInput).trim();

      if (text === BRAND_COLORS_UNDO) {
        if (next.brandColorUndo) {
          next.brandColor = next.brandColorUndo.primary;
          next.secondaryColor = next.brandColorUndo.accent;
          next.selectedPaletteId = next.brandColorUndo.paletteId;
        }
        next.brandColorsConfirmed = false;
        return {
          assistantMessage: assistantMessage(langCode, 'pickBrandColoursPicker'),
          quickReplies: [],
          state: next,
        };
      }

      if (text === BRAND_COLORS_CONTINUE) {
        if (!next.brandColorsConfirmed || !next.brandColor) {
          return {
            assistantMessage: assistantMessage(langCode, 'pickBrandColoursPicker'),
            quickReplies: [],
            state: next,
          };
        }
        if (!next.brandingStep) next.brandingStep = 'logo_intro';
        return {
          assistantMessage: assistantMessage(langCode, 'logoTimeIntro'),
          quickReplies: onboardingOptionsForPhase('logo', next).options,
          state: { ...next, phase: 'logo' },
        };
      }

      const patch = text ? applyBrandColorsFromMessage(text, next) : null;
      if (patch) {
        next.brandColorUndo =
          snapshotBrandColors(next) ?? {
            primary: '#4F46E5',
            accent: '#818CF8',
            paletteId: 'indigo',
          };
        Object.assign(next, patch);
        next.brandColorsConfirmed = true;
        return {
          assistantMessage: assistantMessage(langCode, 'brandColorsConfirmedAck'),
          quickReplies: [],
          state: next,
        };
      }

      if (!text) {
        return {
          assistantMessage: assistantMessage(
            langCode,
            next.brandColorsConfirmed ? 'brandColorsChangeHint' : 'pickBrandColoursPicker'
          ),
          quickReplies: [],
          state: next,
        };
      }

      return {
        assistantMessage: assistantMessage(langCode, 'pickBrandColoursPicker'),
        quickReplies: [],
        state: next,
      };
    }
    case 'logo': {
      const langCode = scriptedLang(next);
      if (!next.brandingStep) next.brandingStep = 'logo_intro';
      const step = next.brandingStep;
      let pricingNote = '';

      const goLayout = () => {
        next.brandingStep = undefined;
        next.generatedLogoCandidates = undefined;
        next.generatedBannerCandidates = undefined;
        next.layoutOptionsOffered = HOMEPAGE_LAYOUTS.map((l) => l.id);
        return advance('layout', layoutPickerBody(langCode));
      };

      const startBanner = () => {
        next.brandingStep = 'banner_intro';
        const opts = onboardingOptionsForPhase('logo', next);
        return {
          assistantMessage: assistantMessage(langCode, 'bannerIntro'),
          quickReplies: opts.options,
          state: next,
        };
      };

      if (rawInput) {
        const intent = interpretQuickReply(rawInput, 'logo', next);
        const val = intent.kind === 'value' ? intent.value : '';

        if (val === '__gen_logo__' || val === '__gen_banner__') {
          const kind = val === '__gen_banner__' ? 'banner' : 'logo';
          const { state: withExtra } = recordPaidExtra(next, 'ai_image_generation');
          Object.assign(next, withExtra);
          next.pendingImageGeneration = kind;
          pricingNote = `\n\n${imageGenerationPricingNote()}`;
          return {
            assistantMessage: `${assistantMessage(langCode, 'creatingImageOptions', {
              kind: imageKindLabel(langCode, kind),
            })}${pricingNote}`,
            quickReplies: [],
            state: next,
          };
        }

        if (val === '__branding_skip__' || isOnboardingSkipIntent(rawInput, next.chatLanguage)) {
          if (step.startsWith('banner') || step === 'banner_intro') {
            return goLayout();
          }
          return startBanner();
        }

        if (val === '__upload_logo__' || val === '__upload_banner__') {
          return {
            assistantMessage: assistantMessage(langCode, 'uploadImageHint'),
            quickReplies: [],
            state: next,
          };
        }

        if (rawInput.startsWith('data:image')) {
          if (step.startsWith('banner') || next.brandingStep === 'banner_pick') {
            next.bannerDataUrl = rawInput;
            return goLayout();
          }
          next.logoDataUrl = rawInput;
          next.generatedLogoCandidates = undefined;
          return startBanner();
        }

        if (step === 'logo_pick' && next.generatedLogoCandidates?.includes(rawInput)) {
          next.logoDataUrl = rawInput;
          next.generatedLogoCandidates = undefined;
          return startBanner();
        }
        if (step === 'banner_pick' && next.generatedBannerCandidates?.includes(rawInput)) {
          next.bannerDataUrl = rawInput;
          next.generatedBannerCandidates = undefined;
          return goLayout();
        }
      }

      if (next.imageGenerationFallback) {
        next.imageGenerationFallback = false;
        return {
          assistantMessage: assistantMessage(langCode, 'aiImageUnavailable'),
          quickReplies: onboardingOptionsForPhase('logo', next).options,
          state: next,
        };
      }

      const opts = onboardingOptionsForPhase('logo', next);
      const introMsg =
        step === 'banner_intro'
          ? assistantMessage(langCode, 'bannerIntroShort')
          : assistantMessage(langCode, 'logoIntroShort');
      return {
        assistantMessage: introMsg,
        quickReplies: opts.options,
        state: next,
      };
    }
    case 'layout': {
      const langLayout = scriptedLang(next);
      const text = (normalizedInput || rawInput).trim();

      if (text === LAYOUT_UNDO) {
        if (next.layoutUndo) {
          next.layout = next.layoutUndo.layout;
          next.headerVariant = next.layoutUndo.headerVariant;
          next.footerVariant = next.layoutUndo.footerVariant;
        }
        next.layoutConfirmed = false;
        return {
          assistantMessage: layoutPickerBody(langLayout),
          quickReplies: [],
          state: next,
        };
      }

      if (text === LAYOUT_CONTINUE) {
        if (!next.layoutConfirmed || !next.layout) {
          return {
            assistantMessage: layoutPickerBody(langLayout),
            quickReplies: [],
            state: next,
          };
        }
        next.pageContentCollect = nextPageContentKey(next) || undefined;
        const firstPage = nextPageContentKey(next);
        if (!firstPage) {
          return afterLayoutContentPhase(next, langLayout, advance);
        }
        return advance('page_content', pageContentPrompt(firstPage, langLayout));
      }

      const layoutMeta = text.match(/^layout:([a-z]+)(?:;header=([a-z]+))?(?:;footer=([a-z]+))?/i);
      if (layoutMeta) {
        if (next.layout) {
          next.layoutUndo = {
            layout: next.layout,
            headerVariant: next.headerVariant || 'balanced',
            footerVariant: next.footerVariant || 'standard',
          };
        }
        next.layout = layoutMeta[1] as StoreLayoutId;
        if (layoutMeta[2]) next.headerVariant = layoutMeta[2] as OnboardingState['headerVariant'];
        if (layoutMeta[3]) next.footerVariant = layoutMeta[3] as OnboardingState['footerVariant'];
        if (!next.headerVariant) next.headerVariant = 'balanced';
        if (!next.footerVariant) next.footerVariant = 'standard';
        next.layoutConfirmed = true;
        return {
          assistantMessage: assistantMessage(langLayout, 'layoutConfirmedAck'),
          quickReplies: [],
          state: next,
        };
      }

      if (!text) {
        return {
          assistantMessage: layoutPickerBody(langLayout),
          quickReplies: [],
          state: next,
        };
      }

      const pick = parseLayoutChoice(text);
      if (pick) {
        if (next.layout) {
          next.layoutUndo = {
            layout: next.layout,
            headerVariant: next.headerVariant || 'balanced',
            footerVariant: next.footerVariant || 'standard',
          };
        }
        next.layout = pick;
        if (!next.headerVariant) next.headerVariant = 'balanced';
        if (!next.footerVariant) next.footerVariant = 'standard';
        next.layoutConfirmed = true;
        return {
          assistantMessage: assistantMessage(langLayout, 'layoutConfirmedAck'),
          quickReplies: [],
          state: next,
        };
      }

      return {
        assistantMessage: layoutPickerBody(langLayout),
        quickReplies: [],
        state: next,
      };
    }
    case 'page_content': {
      const langCode = scriptedLang(next);
      const key = next.pageContentCollect || nextPageContentKey(next);
      if (!key) {
        return afterLayoutContentPhase(next, langCode, advance);
      }
      if (!slotInput) {
        next.pageContentCollect = key;
        const opts = onboardingOptionsForPhase('page_content', next);
        return {
          assistantMessage: pageContentPrompt(key, langCode),
          quickReplies: opts.options,
          state: next,
        };
      }
      const text = (slotInput || rawInput).trim();
      const langPage = next.chatLanguage;
      if (isPageContentWriteIntent(text, langPage)) {
        next = applyPageHeroDraft(next, key);
        next.pageContentCollect = nextPageContentKey(next) || undefined;
      } else if (isPageContentSkipIntent(text, langPage)) {
        next.pageContentSkipped = { ...next.pageContentSkipped, [key]: true };
        next.pageContentCollect = nextPageContentKey(next) || undefined;
      } else if (text) {
        const parsed = parsePageContentTriple(text);
        if (parsed) {
          next.pageContent = { ...next.pageContent, [key]: parsed };
          next.pageContentCollect = nextPageContentKey(next) || undefined;
        } else {
          next.pageContent = {
            ...next.pageContent,
            [key]: {
              title: key === 'about' ? 'About' : key === 'contact' ? 'Contact' : 'Shop',
              heading: text.length > 80 ? `${text.slice(0, 77)}…` : text,
              intro: text,
            },
          };
          next.pageContentCollect = nextPageContentKey(next) || undefined;
        }
      }
      const nextKey = nextPageContentKey(next);
      if (nextKey) {
        next.pageContentCollect = nextKey;
        const opts = onboardingOptionsForPhase('page_content', next);
        return {
          assistantMessage: pageContentPrompt(nextKey, langCode),
          quickReplies: opts.options,
          state: next,
        };
      }
      syncAboutFromPageContent(next);
      return afterLayoutContentPhase(next, langCode, advance);
    }
    case 'products': {
      const langCode = scriptedLang(next);
      if (next.productCollectStep === undefined && next.products.length === 0 && !next.productsSkipped) {
        next.productCollectStep = 'intro';
      }
      let step = next.productCollectStep || 'intro';
      const draft = draftProductFromState(next);

      if (rawInput) {
        const intent = interpretQuickReply(rawInput, 'products', next);
        const val = intent.kind === 'value' ? intent.value : '';

        if (val === '__products_later__' || isAddLaterIntent(rawInput, next.chatLanguage)) {
          if (step === 'intro' && next.products.length === 0) {
            next.productsSkipped = true;
          }
          next.productCollectStep = undefined;
          next.productDraft = undefined;
          next.aboutContent = next.description;
          return advance('feature_consent', beginFeatureConsentMessage(next));
        }

        if (val === '__products_another__' || isAddAnotherProductIntent(rawInput, next.chatLanguage)) {
          next.productDraft = {};
          next.productCollectStep = 'name';
          step = 'name';
        } else if (
          val === '__products_use_draft__' ||
          isUseDraftDescriptionIntent(rawInput, next.chatLanguage)
        ) {
          draft.description = draft.descriptionDraft || draft.description;
          next.productDraft = draft;
          next.productCollectStep = 'photo';
          step = 'photo';
        } else if (val === '__skip_optional__') {
          if (step === 'photo') {
            next.productCollectStep = 'stock';
            step = 'stock';
          } else if (step === 'stock') {
            const limitMsg = onboardingProductLimitMessage(next);
            if (limitMsg) {
              return {
                assistantMessage: limitMsg,
                quickReplies: [],
                state: next,
              };
            }
            const saved = finalizeDraftAsProduct(draft);
            if (saved) next.products.push(saved);
            next.productDraft = undefined;
            next.productCollectStep = 'after_item';
            step = 'after_item';
          }
        } else if (step === 'intro' && rawInput.trim()) {
          draft.name = rawInput.trim();
          next.productDraft = draft;
          next.productCollectStep = 'price';
          step = 'price';
        } else if (step === 'name' && rawInput.trim()) {
          draft.name = rawInput.trim();
          next.productDraft = draft;
          next.productCollectStep = 'price';
          step = 'price';
        } else if (step === 'price') {
          const price = parsePrice(rawInput);
          if (!price) {
            return {
              assistantMessage: uiString(langCode, 'productsPricePrompt'),
              quickReplies: [],
              state: next,
            };
          }
          draft.price = price;
          next.productDraft = draft;
          next.productCollectStep = 'description';
          step = 'description';
        } else if (step === 'description' && rawInput.trim()) {
          draft.ownerDescriptionInput = rawInput.trim();
          const base = buildDescriptionDraft(next, draft.name || 'Item');
          draft.descriptionDraft = `${base}\n\nYou wrote: ${rawInput.trim()}`;
          next.productDraft = draft;
          next.productCollectStep = 'description_confirm';
          step = 'description_confirm';
        } else if (step === 'description_confirm' && rawInput.trim()) {
          draft.description = rawInput.trim();
          next.productDraft = draft;
          next.productCollectStep = 'photo';
          step = 'photo';
        } else if (step === 'photo') {
          if (rawInput.startsWith('data:image')) {
            draft.imageDataUrl = rawInput;
          }
          next.productDraft = draft;
          next.productCollectStep = 'stock';
          step = 'stock';
        } else if (step === 'stock' && rawInput.trim()) {
          draft.stockNote = rawInput.trim();
          const limitMsg = onboardingProductLimitMessage(next);
          if (limitMsg) {
            return {
              assistantMessage: limitMsg,
              quickReplies: [],
              state: next,
            };
          }
          const saved = finalizeDraftAsProduct(draft);
          if (saved) next.products.push(saved);
          next.productDraft = undefined;
          next.productCollectStep = 'after_item';
          step = 'after_item';
        }
      }

      if (isProductsPhaseComplete(next) && (next.products.length > 0 || next.productsSkipped)) {
        next.aboutContent = next.description;
        const summary = formatPaidExtrasSummary(next);
        const msg = summary
          ? assistantMessage(langCode, 'productsAllSetWithExtras', { extras: summary })
          : assistantMessage(langCode, 'productsAllSet');
        return advance('feature_consent', beginFeatureConsentMessage(next));
      }

      const opts = onboardingOptionsForPhase('products', next);
      return {
        assistantMessage: productStepPrompt(langCode, next, step),
        quickReplies: opts.options,
        state: next,
      };
    }
    case 'feature_consent': {
      const featureId = nextFeatureConsentPrompt(next);
      if (!featureId) {
        if (
          next.featureConsent?.custom_domain === true &&
          !next.requestedCustomDomain
        ) {
          return advance(
            'custom_domain_name',
            assistantMessage(scriptedLang(next), 'customDomainAsk')
          );
        }
        if (
          next.featureConsent?.online_card_checkout === true &&
          !next.paymentProviderChoice
        ) {
          return advance(
            'payments_providers',
            paymentsProviderPromptLocalized(next.chatLanguage)
          );
        }
        return advanceToAnswerReview(
          advance,
          assistantMessage(scriptedLang(next), 'featureChoicesSaved'),
          scriptedLang(next)
        );
      }
      const answer = parseFeatureConsentReply(
        normalizedInput || rawInput,
        next.chatLanguage
      );
      if (answer === null) {
        return {
          assistantMessage: featureConsentAssistantMessage(next, featureId),
          quickReplies: onboardingOptionsForPhase('feature_consent', next).options,
          state: next,
        };
      }
      next.featureConsent = { ...(next.featureConsent || {}), [featureId]: answer };
      const followUp = nextFeatureConsentPrompt(next);
      if (!followUp) {
        if (
          next.featureConsent.custom_domain === true &&
          !next.requestedCustomDomain
        ) {
          return advance(
            'custom_domain_name',
            answer
              ? assistantMessage(scriptedLang(next), 'domainAfterPartialSave')
              : assistantMessage(scriptedLang(next), 'domainAfterSave')
          );
        }
        return advanceToAnswerReview(
          advance,
          answer
            ? assistantMessage(scriptedLang(next), 'savedLastFeature')
            : assistantMessage(scriptedLang(next), 'skippedLastFeature'),
          scriptedLang(next)
        );
      }
      return {
        assistantMessage: answer
          ? `${assistantMessage(scriptedLang(next), 'featureConsentSavedPrefix')} ${featureConsentAssistantMessage(next, followUp)}`
          : featureConsentAssistantMessage(next, followUp),
        quickReplies: onboardingOptionsForPhase('feature_consent', next).options,
        state: next,
      };
    }
    case 'custom_domain_name': {
      if (rawInput?.trim()) {
        next.requestedCustomDomain = rawInput.trim().replace(/^https?:\/\//i, '').split('/')[0];
      }
      if (!next.requestedCustomDomain) {
        return {
          assistantMessage: assistantMessage(scriptedLang(next), 'customDomainTypePrompt'),
          quickReplies: [],
          state: next,
        };
      }
      const summary = formatPaidExtrasSummary(next);
      const langDom = scriptedLang(next);
      return advanceToAnswerReview(
        advance,
        summary
          ? assistantMessage(langDom, 'dnsAfterLaunchWithExtras', {
              extras: summary,
              domain: next.requestedCustomDomain,
            })
          : assistantMessage(langDom, 'dnsAfterLaunch', { domain: next.requestedCustomDomain }),
        langDom
      );
    }
    case 'answer_review': {
      const langRev = scriptedLang(next);
      return {
        assistantMessage: assistantMessage(langRev, 'answerReviewGate'),
        quickReplies: localizeOnboardingOptions(['Continue to review'], next.chatLanguage),
        state: next,
      };
    }
    case 'payments_providers': {
      const text = (normalizedInput || rawInput).toLowerCase();
      if (text.includes('yoco') && text.includes('payfast')) next.paymentProviderChoice = 'both';
      else if (text.includes('payfast') || text === '__pay_payfast__') next.paymentProviderChoice = 'payfast';
      else if (text.includes('yoco') || text === '__pay_yoco__') next.paymentProviderChoice = 'yoco';
      else if (/later|decide/.test(text) || text === '__pay_later__') next.paymentProviderChoice = 'undecided';
      else if (rawInput?.trim()) {
        return {
          assistantMessage: paymentsProviderPromptLocalized(next.chatLanguage),
          quickReplies: onboardingOptionsForPhase('payments_providers', next).options,
          state: next,
        };
      }
      if (!next.paymentProviderChoice) {
        return {
          assistantMessage: paymentsProviderPromptLocalized(next.chatLanguage),
          quickReplies: onboardingOptionsForPhase('payments_providers', next).options,
          state: next,
        };
      }
      const summary = formatPaidExtrasSummary(next);
      const langPay = scriptedLang(next);
      return advanceToAnswerReview(
        advance,
        summary
          ? assistantMessage(langPay, 'paymentsNotedWithExtras', { extras: summary })
          : assistantMessage(langPay, 'paymentsNoted'),
        langPay
      );
    }
    case 'review': {
      if (rawInput) {
        const featureId = reviewFeatureToPricingId(rawInput);
        if (featureId) {
          const { state: withExtra, mention } = recordPaidExtra(next, featureId);
          next.paidExtrasSelections = withExtra.paidExtrasSelections;
          if (featureId === 'custom_domain' && !next.requestedCustomDomain) {
            return {
              assistantMessage: `${mention || ''}\n\n${assistantMessage(scriptedLang(next), 'reviewDomainAsk')}`,
              quickReplies: [],
              state: { ...next, phase: 'custom_domain_name' },
            };
          }
          if (featureId === 'online_payments' && !next.paymentProviderChoice) {
            const opts = onboardingOptionsForPhase('payments_providers', next);
            return {
              assistantMessage: `${mention || paymentsProviderPromptLocalized(next.chatLanguage)}\n\n${assistantMessage(scriptedLang(next), 'reviewGatewayAsk')}`,
              quickReplies: opts.options,
              state: { ...next, phase: 'payments_providers' },
            };
          }
          if (mention) {
            const summary = formatPaidExtrasSummary(next);
            return {
              assistantMessage: `${mention}${summary ? `\n\n${summary}` : ''}`,
              quickReplies: onboardingOptionsForPhase('review', next).options,
              state: next,
            };
          }
        }
      }
      if (/go to review/i.test(rawInput)) {
        const opts = onboardingOptionsForPhase('review', next);
        return {
          assistantMessage: appendOptionsToMessage(
            assistantMessage(scriptedLang(next), 'reviewPanelReady'),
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
          assistantMessage(scriptedLang(next), 'reviewPanelLaunch'),
          'review',
          next
        ),
        quickReplies: opts.options,
        state: next,
      };
    }
    default:
      return {
        assistantMessage: assistantMessage(scriptedLang(next), 'defaultChangePrompt'),
        state: next,
      };
  }
}