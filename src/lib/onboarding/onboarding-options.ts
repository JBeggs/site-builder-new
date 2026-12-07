import type { OnboardingPhase, OnboardingState } from './types';
import { LANGUAGE_OPTIONS } from '@/lib/i18n/onboarding-languages';
import { languageQuickReplyLabels } from './opening-turn';

export const OPTIONS_HINT_EN =
  'What can I do here? Tap an option below or type your own answer.';

export const BUSINESS_TYPE_OPTIONS = [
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
  'Classic layout',
  'Minimal layout',
  'Bold layout',
] as const;

export const SITE_FEATURE_OPTIONS = [
  'Shop + contact page',
  'Shop + blog',
  'Shop + about story',
  'Cart, checkout & payments',
  'Contact leads inbox',
  'SEO & analytics',
  'Newsletter & Cal.com booking',
  'All of the above',
] as const;

export const SOCIAL_OPTIONS = ['Skip for now', 'Add Facebook link', 'Add Instagram link'] as const;

export const PRODUCT_OPTIONS = ['Yes, keep this product', 'Edit product details', 'Add another later'];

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
        hint: OPTIONS_HINT_EN,
        options: languageQuickReplyLabels(),
        variant: 'chips',
      };
    case 'account_email':
      return {
        hint: OPTIONS_HINT_EN,
        options: ['hello@myshop.co.za', 'Use a Gmail I check daily'],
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
        hint: OPTIONS_HINT_EN,
        options: ['Sunrise Bakery', 'Cape Crafts Co.', 'Urban Fix Services', 'Type my own name'],
        variant: 'chips',
      };
    case 'what_you_sell':
      return {
        hint: OPTIONS_HINT_EN,
        options: [...BUSINESS_TYPE_OPTIONS],
        variant: 'cards',
      };
    case 'address':
      return {
        hint: OPTIONS_HINT_EN,
        options: [
          '12 Main Rd, Cape Town, ZA',
          '45 Church St, Johannesburg, ZA',
          'Online only — no street address',
        ],
        variant: 'chips',
      };
    case 'contact':
      return {
        hint: OPTIONS_HINT_EN,
        options: [
          state.email ? `Email: ${state.email}` : 'hello@myshop.co.za',
          '+27 11 555 0100',
          'Use owner email for contact',
        ],
        variant: 'chips',
      };
    case 'social':
      return {
        hint: OPTIONS_HINT_EN,
        options: [...SOCIAL_OPTIONS],
        variant: 'chips',
      };
    case 'brand_colors':
      return {
        hint: OPTIONS_HINT_EN,
        options: [...BRAND_COLOR_OPTIONS],
        variant: 'cards',
      };
    case 'logo':
      return {
        hint: OPTIONS_HINT_EN,
        options: ['Skip logo for now', 'Describe my logo in text'],
        variant: 'chips',
      };
    case 'layout':
      return {
        hint: OPTIONS_HINT_EN,
        options: [...LAYOUT_OPTIONS],
        variant: 'cards',
      };
    case 'products':
      return {
        hint: OPTIONS_HINT_EN,
        options: [...PRODUCT_OPTIONS],
        variant: 'chips',
      };
    case 'review':
      return {
        hint: OPTIONS_HINT_EN,
        options: [...SITE_FEATURE_OPTIONS, ...REVIEW_OPTIONS],
        variant: 'cards',
      };
    default:
      return { hint: OPTIONS_HINT_EN, options: [], variant: 'chips' };
  }
}

/** Map UI option labels to values the scripted flow understands. */
export function normalizeOnboardingQuickReply(label: string, phase: OnboardingPhase): string {
  const t = label.trim();
  if (t === 'Type my own name' || t === 'Continue') return '';
  if (t === 'Use owner email for contact' && phase === 'contact') {
    return 'use owner email';
  }
  if (t.startsWith('Email: ')) return t.replace('Email: ', '');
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
  if (t === 'Skip for now' || t === 'Skip logo for now') return 'skip';
  if (t === 'Add Facebook link') return 'https://facebook.com/myshop';
  if (t === 'Add Instagram link') return 'https://instagram.com/myshop';
  if (t === 'Yes, keep this product') return 'yes';
  if (t === 'Edit product details') return 'edit my product';
  if (t === 'Add another later') return 'yes';
  if (t === 'Jump to review panel') return 'go to review';
  if (LANGUAGE_OPTIONS.some((l) => l.label === t)) return t;
  return t;
}

export function appendOptionsToMessage(message: string, phase: OnboardingPhase, state: OnboardingState): string {
  const { hint, options } = onboardingOptionsForPhase(phase, state);
  if (!options.length) return message;
  if (message.includes('What can I do here')) return message;
  const list = options.map((o) => `• ${o}`).join('\n');
  return `${message}\n\n${hint}\n${list}`;
}