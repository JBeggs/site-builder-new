import type { OnboardingPhase, OnboardingState } from './types';
import { isNewsSite } from './onboarding-news';
import { isBusinessContextComplete } from './onboarding-context';
import { isPageContentComplete } from './onboarding-page-content';

export type ProgressSectionId =
  | 'account'
  | 'business'
  | 'location'
  | 'brand'
  | 'layout'
  | 'pages'
  | 'catalog'
  | 'review';

export type OnboardingProgressSection = {
  id: ProgressSectionId;
  label: string;
  phases: OnboardingPhase[];
};

const BASE_SECTIONS: OnboardingProgressSection[] = [
  {
    id: 'account',
    label: 'Account',
    phases: ['language', 'account_email', 'account_password'],
  },
  {
    id: 'business',
    label: 'Business',
    phases: ['company_name', 'what_you_sell', 'business_context', 'news_coverage', 'news_sections', 'news_editors'],
  },
  {
    id: 'location',
    label: 'Location & contact',
    phases: ['address', 'contact', 'social'],
  },
  {
    id: 'brand',
    label: 'Brand',
    phases: ['brand_colors', 'logo'],
  },
  {
    id: 'layout',
    label: 'Layout',
    phases: ['layout'],
  },
  {
    id: 'pages',
    label: 'Pages',
    phases: ['page_content'],
  },
  {
    id: 'catalog',
    label: 'Products',
    phases: ['products'],
  },
  {
    id: 'review',
    label: 'Review',
    phases: ['review', 'complete'],
  },
];

function sectionsForState(state: OnboardingState): OnboardingProgressSection[] {
  const news = isNewsSite(state);
  return BASE_SECTIONS.filter((s) => {
    if (news && s.id === 'catalog') return false;
    if (!news && (s.phases.includes('news_coverage') && s.id === 'business')) {
      return true;
    }
    return true;
  }).map((s) => {
    if (s.id !== 'business') return s;
    if (news) return s;
    return {
      ...s,
      phases: s.phases.filter((p) => !p.startsWith('news_')),
    };
  });
}

export function onboardingProgressForPhase(
  state: OnboardingState
): { step: number; total: number; sectionLabel: string; sectionIndex: number; sectionTotal: number } {
  const sections = sectionsForState(state);
  const phase = state.phase;
  let step = 0;
  let total = 0;
  let sectionLabel = 'Setup';
  let sectionIndex = 0;

  for (let i = 0; i < sections.length; i += 1) {
    const section = sections[i];
    const weight = section.phases.length;
    total += weight;
    if (section.phases.includes(phase)) {
      sectionLabel = section.label;
      sectionIndex = i + 1;
      const phaseIdx = section.phases.indexOf(phase);
      step = sections.slice(0, i).reduce((sum, sec) => sum + sec.phases.length, 0) + phaseIdx + 1;
      break;
    }
    if (phase === 'review' || phase === 'complete') {
      sectionLabel = 'Review';
      sectionIndex = sections.length;
      step = total;
    }
  }

  if (phase === 'business_context' && !isBusinessContextComplete(state)) {
    sectionLabel = 'Business story';
  }
  if (phase === 'page_content' && !isPageContentComplete(state)) {
    sectionLabel = 'Page copy';
  }

  return {
    step: Math.max(1, step),
    total: Math.max(step, total),
    sectionLabel,
    sectionIndex,
    sectionTotal: sections.length,
  };
}