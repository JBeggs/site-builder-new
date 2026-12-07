import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAcceptedAnswerFixes } from './apply-answer-fix';
import type { OnboardingState } from './types';
import type { AnswerFixProposal } from './onboarding-answer-review-types';

test('applyAcceptedAnswerFixes updates only accepted fields', () => {
  const state: OnboardingState = {
    phase: 'answer_review',
    companyName: 'Old Name',
    email: 'a@b.com',
  };
  const proposals: AnswerFixProposal[] = [
    {
      id: '1',
      source: 'rules',
      field: 'companyName',
      fieldLabel: 'Name',
      currentValue: 'Old Name',
      suggestedValue: 'New Name',
      reason: 'Typo',
    },
    {
      id: '2',
      source: 'rules',
      field: 'contactEmail',
      fieldLabel: 'Email',
      currentValue: '',
      suggestedValue: 'shop@b.com',
      reason: 'Missing',
    },
  ];
  const next = applyAcceptedAnswerFixes(state, proposals, { '1': 'accepted', '2': 'rejected' });
  assert.equal(next.companyName, 'New Name');
  assert.equal(next.contactEmail, undefined);
});