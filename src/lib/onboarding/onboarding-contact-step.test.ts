import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState, type ChatMessage } from './types';
import { ownerEmailContactLabel } from './onboarding-quick-reply-policy';

function userMsg(content: string): ChatMessage {
  return { id: `u-${content.length}`, role: 'user', content, createdAt: Date.now() };
}

const atContact = () => ({
  ...emptyOnboardingState(),
  chatLanguage: 'en' as const,
  phase: 'contact' as const,
  email: 'jody@gmail.com',
  password: 'x',
  companyName: 'Co',
  whatYouSell: 'Shop',
  addressLine: '1 Road, City',
});

describe('onboarding contact step', () => {
  it('quick replies use real owner email label, not fake examples', () => {
    const state = atContact();
    const turn = runScriptedOnboardingTurn([], state);
    assert.ok(turn.quickReplies?.includes(ownerEmailContactLabel('jody@gmail.com')));
    assert.ok(turn.quickReplies?.every((o) => !/hello@myshop|555\s*0100/i.test(o)));
  });

  it('owner email intent then phone skip advances to social', () => {
    const state = atContact();
    const afterOwner = runScriptedOnboardingTurn(
      [userMsg(ownerEmailContactLabel('jody@gmail.com'))],
      state
    );
    assert.equal(afterOwner.state.contactEmail, 'jody@gmail.com');
    const afterSkip = runScriptedOnboardingTurn(
      [userMsg(ownerEmailContactLabel('jody@gmail.com')), userMsg('Skip')],
      afterOwner.state
    );
    assert.equal(afterSkip.state.phase, 'social');
    assert.equal(afterSkip.state.contactPhoneSkipped, true);
  });
});