import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { shouldIgnoreForSlotFilling, slotFillingUserInput } from './onboarding-slot-input';
import { emptyOnboardingState } from './types';

describe('onboarding slot input guards', () => {
  it('ignores password confirmation messages', () => {
    const state = emptyOnboardingState();
    assert.ok(shouldIgnoreForSlotFilling('Password saved securely', state));
    assert.equal(slotFillingUserInput('Password saved securely', state), '');
    assert.equal(slotFillingUserInput('Valley Voice', state), 'Valley Voice');
  });
});