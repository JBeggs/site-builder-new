import type { OnboardingState } from './types';
import type { AnswerFixProposal } from './onboarding-answer-review-types';
import {
  parseEmailInput,
  parseHttpUrlInput,
  parseSaPhoneInput,
} from './onboarding-field-validation';
import { isFeatureConsentPhaseComplete } from '@/lib/commerce/feature-consent';
import { contactIsPhoneOnly } from './onboarding-contact';
import { isScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

const PASSWORD_LIKE = /password saved|saved securely|•{3,}/i;
const BOGUS_NAME = /^(test|asdf|dfdf|n\/a|none|password)/i;

function push(
  list: AnswerFixProposal[],
  proposal: Omit<AnswerFixProposal, 'id' | 'source'> & { source?: AnswerFixProposal['source'] }
) {
  list.push({
    id: `fix-${list.length + 1}`,
    source: proposal.source ?? 'rules',
    field: proposal.field,
    fieldLabel: proposal.fieldLabel,
    currentValue: proposal.currentValue,
    suggestedValue: proposal.suggestedValue,
    reason: proposal.reason,
  });
}

function socialFields(state: OnboardingState): { key: string; label: string; value?: string }[] {
  const s = state.social || {};
  return [
    { key: 'social.instagram', label: 'Instagram URL', value: s.instagram },
    { key: 'social.facebook', label: 'Facebook URL', value: s.facebook },
    { key: 'social.twitter', label: 'Twitter URL', value: s.twitter },
    { key: 'social.linkedin', label: 'LinkedIn URL', value: s.linkedin },
    { key: 'social.website', label: 'Website URL', value: s.website },
  ].filter((r) => r.value?.trim());
}

export function ruleBasedAnswerFixes(state: OnboardingState): AnswerFixProposal[] {
  const fixes: AnswerFixProposal[] = [];

  if (state.email && !parseEmailInput(state.email).ok) {
    push(fixes, {
      field: 'email',
      fieldLabel: 'Owner account email',
      currentValue: state.email,
      suggestedValue: '',
      reason: 'This does not look like a valid email address.',
    });
  }
  if (
    state.contactEmail &&
    !parseEmailInput(state.contactEmail).ok &&
    !contactIsPhoneOnly(state)
  ) {
    push(fixes, {
      field: 'contactEmail',
      fieldLabel: 'Contact email',
      currentValue: state.contactEmail,
      suggestedValue: state.email && parseEmailInput(state.email).ok ? state.email : '',
      reason: 'Contact email should be a valid address customers can use.',
    });
  }
  if (state.contactPhone && !state.contactPhoneSkipped && !parseSaPhoneInput(state.contactPhone).ok) {
    push(fixes, {
      field: 'contactPhone',
      fieldLabel: 'Contact phone',
      currentValue: state.contactPhone,
      suggestedValue: '',
      reason: 'Use a South African number (0XXXXXXXXX or 27XXXXXXXXX).',
    });
  }

  const name = state.companyName?.trim() || '';
  if (name && (PASSWORD_LIKE.test(name) || BOGUS_NAME.test(name))) {
    push(fixes, {
      field: 'companyName',
      fieldLabel: 'Company / site name',
      currentValue: name,
      suggestedValue: '',
      reason: 'This looks like a placeholder or a system message — not your business name.',
    });
  }

  for (const row of socialFields(state)) {
    const v = row.value!.trim();
    if (!parseHttpUrlInput(v).ok) {
      push(fixes, {
        field: row.key,
        fieldLabel: row.label,
        currentValue: v,
        suggestedValue: v.startsWith('http') ? v : `https://${v.replace(/^\/+/, '')}`,
        reason: 'Social links should be full https URLs.',
      });
    }
  }

  for (const key of ['about', 'contact', 'shop'] as const) {
    const hero = state.pageContent?.[key];
    if (!hero?.heading?.trim() || !hero?.intro?.trim()) {
      push(fixes, {
        field: `pageContent.${key}`,
        fieldLabel: `${key} page content`,
        currentValue:
          hero?.heading?.trim() || hero?.intro?.trim()
            ? [
                hero?.heading?.trim() ? `Heading: ${hero.heading.trim()}` : '',
                hero?.intro?.trim() ? `Intro: ${hero.intro.trim()}` : '',
              ]
                .filter(Boolean)
                .join(' · ')
            : '(empty)',
        suggestedValue:
          hero?.heading?.trim() && !hero?.intro?.trim()
            ? JSON.stringify({
                title: hero.title || `${key} page`,
                heading: hero.heading.trim(),
                intro: hero.intro?.trim() || `Learn more about us on our ${key} page.`,
              })
            : '',
        reason: `Missing heading or intro for the ${key} page — add copy before launch.`,
      });
    }
  }

  if (
    state.chatLanguage &&
    isScriptedChatLang(state.chatLanguage) &&
    state.companyName &&
    /[àáâãäåæçèéêëìíîïñòóôõöùúûüý]/i.test(state.companyName) &&
    state.chatLanguage === 'en'
  ) {
    push(fixes, {
      field: 'companyName',
      fieldLabel: 'Company name (language)',
      currentValue: state.companyName,
      suggestedValue: state.companyName,
      reason: 'You chose English chat but the company name has accented characters — confirm it is correct.',
    });
  }

  if (isFeatureConsentPhaseComplete(state)) {
    const consent = state.featureConsent || {};
    if (consent.online_card_checkout && consent.whatsapp_email_enquiries === false) {
      push(fixes, {
        field: 'featureConsent',
        fieldLabel: 'Feature choices',
        currentValue: 'Checkout on, enquiries off',
        suggestedValue: 'Turn on WhatsApp/email enquiries or disable checkout',
        reason: 'Without enquiries, Free-tier visitors may have no way to contact you about products.',
      });
    }
  }

  return fixes;
}