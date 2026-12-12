import type { OnboardingState } from './types';
import type { AnswerFixProposal } from './onboarding-answer-review-types';
import { pageHeroFromAnswerFixValue } from './onboarding-answer-review-values';
import { propagateAnswerFixSideEffects } from './answer-fix-propagate';
import { logAnswerReviewAcceptDiagnostics } from './onboarding-launch-diagnostics';

function setByPath(state: OnboardingState, field: string, value: string): OnboardingState {
  const before = state;
  const next: OnboardingState = {
    ...state,
    products: [...(state.products || [])],
    social: { ...(state.social || {}) },
  };

  if (field === 'companyName') next.companyName = value;
  else if (field === 'whatYouSell') {
    next.whatYouSell = value;
    next.description = value;
  } else if (field === 'description') {
    next.description = value;
    next.whatYouSell = value;
  } else if (field === 'email') next.email = value;
  else if (field === 'contactEmail') next.contactEmail = value;
  else if (field === 'contactPhone') next.contactPhone = value;
  else if (field.startsWith('social.')) {
    const key = field.split('.')[1] as keyof NonNullable<OnboardingState['social']>;
    if (value) next.social = { ...next.social, [key]: value };
    else if (next.social) delete next.social[key];
  } else if (field.startsWith('pageContent.')) {
    const pageKey = field.split('.')[1] as 'about' | 'contact' | 'shop';
    const existing = next.pageContent?.[pageKey];
    const parsed = pageHeroFromAnswerFixValue(field, value, existing);
    if (!parsed) return state;
    next.pageContent = { ...next.pageContent, [pageKey]: parsed };
    if (pageKey === 'about' && parsed.intro?.trim()) {
      next.aboutContent = parsed.intro.trim();
    }
  } else if (field === 'featureConsent.newsletter_signup') {
    next.featureConsent = { ...next.featureConsent, newsletter_signup: false };
  } else {
    return state;
  }

  return propagateAnswerFixSideEffects(next, field, value, before);
}

export function applySingleAnswerFix(
  state: OnboardingState,
  proposal: AnswerFixProposal
): OnboardingState {
  if (!proposal.suggestedValue && !proposal.field.startsWith('pageContent')) {
    logAnswerReviewAcceptDiagnostics({
      step: 'answer_review_accept',
      proposalId: proposal.id,
      field: proposal.field,
      applied: false,
      reason: 'empty_suggested_value',
    });
    return state;
  }
  const next = setByPath(state, proposal.field, proposal.suggestedValue);
  const applied = next !== state;
  logAnswerReviewAcceptDiagnostics({
    step: 'answer_review_accept',
    proposalId: proposal.id,
    field: proposal.field,
    applied,
    reason: applied ? undefined : 'set_by_path_no_change',
  });
  return next;
}

export function applyAcceptedAnswerFixes(
  state: OnboardingState,
  proposals: AnswerFixProposal[],
  decisions: Record<string, 'accepted' | 'rejected'>
): OnboardingState {
  let next = state;
  for (const p of proposals) {
    if (decisions[p.id] !== 'accepted') continue;
    if (!p.suggestedValue && !p.field.startsWith('pageContent')) continue;
    next = setByPath(next, p.field, p.suggestedValue);
  }
  return next;
}