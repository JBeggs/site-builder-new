import type { OnboardingPhase, OnboardingState } from './types';
import { LANGUAGE_OPTIONS } from '@/lib/i18n/onboarding-languages';
import { languageQuickReplyLabels } from './opening-turn';
import { uiString } from '@/lib/i18n/onboarding-ui';
import {
  ADDRESS_SKIP_OPTION,
  ONLINE_ONLY_ADDRESS_OPTION,
} from './onboarding-address';
import { ownerEmailContactLabel } from './onboarding-quick-reply-policy';
import {
  PRODUCTS_ADD_ANOTHER_OPTION,
  PRODUCTS_ADD_LATER_OPTION,
  PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION,
} from './onboarding-products';

/** Shown only in the quick-options chrome — never in assistant bubbles. */
export const OPTIONS_HINT_EN = 'Tap an option or type below';

function optionsHint(state: OnboardingState): string {
  return uiString(state.chatLanguage, 'quickOptionsHint');
}

export const NEWS_MAGAZINE_BUSINESS_TYPE = 'News / magazine site' as const;

export const BUSINESS_TYPE_OPTIONS = [
  NEWS_MAGAZINE_BUSINESS_TYPE,
  'Bakery & food',
  'Fashion & retail',
  'Beauty & wellness',
  'Services & consulting',
  'Home & garden',
  'Tech & digital',
  'Other (type yours)',
] as const;

export const BRAND_COLOR_OPTIONS = [
  'Indigo #4F46E5',
  'Green #059669',
  'Amber #D97706',
  'Purple #7C3AED',
  'Rose #E11D48',
  'Custom (type hex)',
] as const;

export const LAYOUT_OPTIONS = [
  'Modern layout',
  'Bold hero layout',
  'Minimal layout',
  'Classic shop layout',
  'Grid showcase layout',
  'Story layout',
] as const;

export const SITE_FEATURE_OPTIONS = [
  'Shop + contact page',
  'Shop + blog',
  'Shop + about story',
  'Cart, checkout & payments',
  'Custom domain',
  'Contact leads inbox',
  'SEO & analytics',
  'Newsletter & Cal.com booking',
  'All of the above',
] as const;

export const PAYMENT_PROVIDER_OPTIONS = [
  'Yoco',
  'PayFast',
  'Both Yoco and PayFast',
  'Decide later',
] as const;

export const SOCIAL_SKIP_OPTION = 'Skip for now';
export const SOCIAL_FACEBOOK_INTENT = 'Add Facebook link';
export const SOCIAL_INSTAGRAM_INTENT = 'Add Instagram link';

export const REVIEW_OPTIONS = ['Jump to review panel', 'Keep chatting'];

export type PhaseOptions = {
  hint: string;
  options: string[];
  variant: 'chips' | 'cards';
};

export function onboardingOptionsForPhase(
  phase: OnboardingPhase,
  state: OnboardingState
): PhaseOptions {
  switch (phase) {
    case 'language':
      return {
        hint: optionsHint(state),
        options: languageQuickReplyLabels(),
        variant: 'chips',
      };
    case 'account_email':
      return {
        hint: optionsHint(state),
        options: [uiString(state.chatLanguage, 'useGmailIntentLabel')],
        variant: 'chips',
      };
    case 'account_password':
      return {
        hint: 'Use the secure password field below (not the chat box).',
        options: [],
        variant: 'chips',
      };
    case 'company_name':
      return {
        hint: optionsHint(state),
        options: [uiString(state.chatLanguage, 'typeCompanyNameIntentLabel')],
        variant: 'chips',
      };
    case 'what_you_sell':
      return {
        hint: optionsHint(state),
        options: [...BUSINESS_TYPE_OPTIONS],
        variant: 'cards',
      };
    case 'business_context':
      return {
        hint: optionsHint(state),
        options: ['Skip'],
        variant: 'chips',
      };
    case 'page_content':
      return {
        hint: optionsHint(state),
        options: ['Write it for me', 'Skip'],
        variant: 'chips',
      };
    case 'address': {
      const field = state.addressCollectField;
      const options: string[] = [ONLINE_ONLY_ADDRESS_OPTION];
      if (field === 'suburb' || field === 'postal') {
        options.unshift(ADDRESS_SKIP_OPTION);
      }
      return {
        hint: optionsHint(state),
        options,
        variant: 'chips',
      };
    }
    case 'contact': {
      const options: string[] = [];
      if (state.contactCollectField === 'phone') {
        options.push(uiString(state.chatLanguage, 'contactSkipOption'));
      } else {
        if (state.email && !state.contactEmail?.trim()) {
          options.push(ownerEmailContactLabel(state.email));
        }
        options.push(uiString(state.chatLanguage, 'contactSkipOption'));
      }
      return {
        hint: optionsHint(state),
        options,
        variant: 'chips',
      };
    }
    case 'social':
      return {
        hint: optionsHint(state),
        options: [
          uiString(state.chatLanguage, 'socialSkipOption'),
          uiString(state.chatLanguage, 'socialFacebookIntent'),
          uiString(state.chatLanguage, 'socialInstagramIntent'),
        ],
        variant: 'chips',
      };
    case 'brand_colors':
      return {
        hint: optionsHint(state),
        options: [...BRAND_COLOR_OPTIONS],
        variant: 'cards',
      };
    case 'logo': {
      const step = state.brandingStep || 'logo_intro';
      const isBanner = step.startsWith('banner');
      const options: string[] = [];
      if (step === 'logo_pick' || step === 'banner_pick') {
        options.push(isBanner ? 'Generate banner with AI' : 'Generate logo with AI');
        options.push(isBanner ? 'Skip banner for now' : 'Skip logo for now');
      } else {
        options.push(isBanner ? 'Upload my banner' : 'Upload my logo');
        options.push(isBanner ? 'Generate banner with AI' : 'Generate logo with AI');
        options.push(isBanner ? 'Skip banner for now' : 'Skip logo for now');
      }
      return {
        hint: optionsHint(state),
        options,
        variant: 'chips',
      };
    }
    case 'layout':
      return {
        hint: optionsHint(state),
        options: [...LAYOUT_OPTIONS],
        variant: 'cards',
      };
    case 'products': {
      const step = state.productCollectStep || 'intro';
      const options: string[] = [];
      if (step === 'intro' || step === 'after_item') {
        options.push(uiString(state.chatLanguage, 'productsAddLater'));
      }
      if (step === 'after_item') {
        options.push(uiString(state.chatLanguage, 'productsAddAnother'));
      }
      if (step === 'description_confirm') {
        options.push(uiString(state.chatLanguage, 'productsUseDraftDescription'));
      }
      if (step === 'photo' || step === 'stock') {
        options.push(uiString(state.chatLanguage, 'contactSkipOption'));
      }
      return {
        hint: optionsHint(state),
        options,
        variant: 'chips',
      };
    }
    case 'review':
      return {
        hint: optionsHint(state),
        options: [...SITE_FEATURE_OPTIONS, ...REVIEW_OPTIONS],
        variant: 'cards',
      };
    case 'payments_providers':
      return {
        hint: optionsHint(state),
        options: [...PAYMENT_PROVIDER_OPTIONS],
        variant: 'chips',
      };
    case 'feature_consent':
      return {
        hint: 'Yes turns it on. No or Skip leaves it off.',
        options: ['Yes', 'No', 'Skip'],
        variant: 'chips',
      };
    default:
      return { hint: optionsHint(state), options: [], variant: 'chips' };
  }
}

/** Map UI option labels to values the scripted flow understands. */
export function normalizeOnboardingQuickReply(label: string, phase: OnboardingPhase): string {
  const t = label.trim();
  if (t === 'Type my own name' || /^type my company name$/i.test(t) || t === 'Continue') return '';
  if (t === ONLINE_ONLY_ADDRESS_OPTION) return ONLINE_ONLY_ADDRESS_OPTION;
  if (t === ADDRESS_SKIP_OPTION) return ADDRESS_SKIP_OPTION;
  if (/^use owner email/i.test(t) && phase === 'contact') return '__use_owner_email__';
  if ((t === 'Skip' || t === SOCIAL_SKIP_OPTION) && phase === 'contact') return '__contact_skip__';
  if (t === 'Modern layout') return 'modern';
  if (t === 'Classic layout') return 'classic';
  if (t === 'Minimal layout') return 'minimal';
  if (t === 'Bold layout') return 'bold';
  if (t.startsWith('Indigo')) return '#4F46E5';
  if (t.startsWith('Green')) return '#059669';
  if (t.startsWith('Amber')) return '#D97706';
  if (t.startsWith('Purple')) return '#7C3AED';
  if (t.startsWith('Rose')) return '#E11D48';
  if (t === 'Custom (type hex)') return '';
  if (t === SOCIAL_SKIP_OPTION || t === 'Skip logo for now' || t === 'Skip banner for now') return 'skip';
  if (t === 'Generate logo with AI') return '__gen_logo__';
  if (t === 'Generate banner with AI') return '__gen_banner__';
  if (t === 'Upload my logo') return '__upload_logo__';
  if (t === 'Upload my banner') return '__upload_banner__';
  if (t === SOCIAL_FACEBOOK_INTENT) return '__social_facebook__';
  if (t === SOCIAL_INSTAGRAM_INTENT) return '__social_instagram__';
  if (t === PRODUCTS_ADD_LATER_OPTION || /add products later/i.test(t)) return '__products_later__';
  if (t === PRODUCTS_ADD_ANOTHER_OPTION) return '__products_another__';
  if (t === PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION) return '__products_use_draft__';
  if (t === 'Jump to review panel') return 'go to review';
  if (t === 'Yoco') return '__pay_yoco__';
  if (t === 'PayFast') return '__pay_payfast__';
  if (t === 'Both Yoco and PayFast') return '__pay_both__';
  if (t === 'Decide later') return '__pay_later__';
  if (LANGUAGE_OPTIONS.some((l) => l.label === t)) return t;
  return t;
}

const LEGACY_HINT_IN_BUBBLE =
  /What can I do here\? Tap an option below or type your own answer\.?/gi;

/** Options render in the quick-reply UI — do not duplicate hint or bullets in chat bubbles. */
export function appendOptionsToMessage(message: string, _phase?: OnboardingPhase, _state?: OnboardingState): string {
  return stripOnboardingHintFromBubble(message);
}

export function stripOnboardingHintFromBubble(message: string): string {
  let text = message.replace(LEGACY_HINT_IN_BUBBLE, '').trim();
  text = text.replace(/\n{3,}/g, '\n\n');
  return text;
}