import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import { invalidateCompletedAnswerReview } from './invalidate-answer-review';

describe('invalidateCompletedAnswerReview', () => {
  it('clears completed when the user edits after answer review', () => {
    const next = invalidateCompletedAnswerReview(true, {
      ...emptyOnboardingState(),
      companyName: 'Edited',
      answerReview: { proposals: [], decisions: {}, completed: true },
    });
    assert.equal(next.answerReview?.completed, false);
  });

  it('does not change state when answer review was not completed', () => {
    const next = invalidateCompletedAnswerReview(false, {
      ...emptyOnboardingState(),
      companyName: 'Edited',
    });
    assert.equal(next.answerReview?.completed, undefined);
  });
});