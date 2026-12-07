import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  proposalsForTab,
  reviewFieldTab,
  reviewTabHasIssues,
  reviewTabIssueMap,
} from './onboarding-review-tabs';
import { emptyOnboardingState } from './types';

describe('onboarding review tabs', () => {
  it('maps fields to tabs', () => {
    assert.equal(reviewFieldTab('companyName'), 'business');
    assert.equal(reviewFieldTab('pageContent.shop'), 'pages');
    assert.equal(reviewFieldTab('email'), 'plan');
    assert.equal(reviewFieldTab('contactPhone'), 'contact');
  });

  it('flags plan tab when email missing', () => {
    const state = { ...emptyOnboardingState(), companyName: 'Acme', whatYouSell: 'stuff' };
    assert.equal(reviewTabHasIssues(state, 'plan'), true);
    assert.equal(reviewTabHasIssues({ ...state, email: 'a@b.co', password: 'passwordpassword' }, 'plan'), false);
  });

  it('groups proposals by tab', () => {
    const proposals = [
      {
        id: '1',
        field: 'email',
        fieldLabel: 'Email',
        currentValue: 'bad',
        suggestedValue: '',
        reason: 'Invalid',
        source: 'rules' as const,
      },
      {
        id: '2',
        field: 'companyName',
        fieldLabel: 'Name',
        currentValue: 'x',
        suggestedValue: 'y',
        reason: 'Typo',
        source: 'rules' as const,
      },
    ];
    assert.equal(proposalsForTab('plan', proposals).length, 1);
    const map = reviewTabIssueMap(emptyOnboardingState(), proposals);
    assert.equal(map.plan, true);
    assert.equal(map.business, true);
  });
});