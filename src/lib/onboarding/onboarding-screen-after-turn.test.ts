import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveOnboardingScreenAfterTurn } from './onboarding-screen-after-turn';

describe('resolveOnboardingScreenAfterTurn', () => {
  it('stays on chat when review phase picks an extra (regression)', () => {
    const screen = resolveOnboardingScreenAfterTurn({
      currentScreen: 'chat',
      previousPhase: 'open_chat',
      nextPhase: 'review',
      userOutbound: 'Shop + contact page',
    });
    assert.equal(screen, 'chat');
  });

  it('opens review when explicitly going to review', () => {
    const screen = resolveOnboardingScreenAfterTurn({
      currentScreen: 'chat',
      previousPhase: 'open_chat',
      nextPhase: 'review',
      userOutbound: 'go to review',
    });
    assert.equal(screen, 'review');
  });

  it('opens review when first entering review phase from answer flow', () => {
    const screen = resolveOnboardingScreenAfterTurn({
      currentScreen: 'chat',
      previousPhase: 'answer_review',
      nextPhase: 'review',
      userOutbound: 'Continue to review',
    });
    assert.equal(screen, 'review');
  });
});