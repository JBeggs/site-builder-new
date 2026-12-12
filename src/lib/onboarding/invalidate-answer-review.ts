import type { OnboardingState } from './types';

/** After the user edits answers on the final review screen, Check my answers must run again before launch. */
export function invalidateCompletedAnswerReview(
  wasCompleted: boolean,
  next: OnboardingState
): OnboardingState {
  if (!wasCompleted) return next;
  return {
    ...next,
    answerReview: { proposals: [], decisions: {}, completed: false },
  };
}