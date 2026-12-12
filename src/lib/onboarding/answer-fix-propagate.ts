import type { OnboardingState, PageHeroContent } from './types';
import { pageHeroFromAnswerFixValue } from './onboarding-answer-review-values';

function replaceBusinessNameInHero(
  hero: PageHeroContent | undefined,
  oldName: string,
  newName: string
): PageHeroContent | undefined {
  if (!hero || !oldName || oldName === newName) return hero;
  const next = { ...hero };
  if (next.heading?.includes(oldName)) {
    next.heading = next.heading.split(oldName).join(newName);
  }
  if (next.intro?.includes(oldName)) {
    next.intro = next.intro.split(oldName).join(newName);
  }
  if (next.title?.includes(oldName)) {
    next.title = next.title.split(oldName).join(newName);
  }
  return next;
}

/** Sync dependent onboarding fields after a single answer-review fix is applied. */
export function propagateAnswerFixSideEffects(
  state: OnboardingState,
  field: string,
  value: string,
  before: OnboardingState
): OnboardingState {
  let next: OnboardingState = { ...state };

  if (field === 'whatYouSell' || field === 'description') {
    const sell = value.trim();
    next.whatYouSell = sell;
    next.description = sell;
  }

  if (field === 'companyName') {
    const oldName = before.companyName?.trim() || '';
    const newName = value.trim();
    if (oldName && newName && oldName !== newName) {
      const pageContent = { ...next.pageContent };
      for (const key of ['about', 'contact', 'shop'] as const) {
        const updated = replaceBusinessNameInHero(pageContent[key], oldName, newName);
        if (updated) pageContent[key] = updated;
      }
      next.pageContent = pageContent;
      if (next.aboutContent?.includes(oldName)) {
        next.aboutContent = next.aboutContent.split(oldName).join(newName);
      }
    }
  }

  if (field.startsWith('pageContent.')) {
    const pageKey = field.split('.')[1] as 'about' | 'contact' | 'shop';
    const existing = before.pageContent?.[pageKey];
    const parsed = pageHeroFromAnswerFixValue(field, value, existing);
    if (parsed && pageKey === 'about' && parsed.intro?.trim()) {
      next.aboutContent = parsed.intro.trim();
    }
  }

  return next;
}