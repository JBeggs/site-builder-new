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

test('applyAcceptedAnswerFixes applies pageContent object JSON and plain intro text', () => {
  const state: OnboardingState = {
    phase: 'answer_review',
    pageContent: {
      about: { title: 'About', heading: 'Old', intro: 'Old intro' },
    },
  };
  const objectFix: AnswerFixProposal = {
    id: 'pc1',
    source: 'ai',
    field: 'pageContent.about',
    fieldLabel: 'About',
    currentValue: '{}',
    suggestedValue: JSON.stringify({
      title: 'About',
      heading: 'About us',
      intro: 'We bake daily.',
    }),
    reason: 'Improve copy',
  };
  const plainFix: AnswerFixProposal = {
    id: 'pc2',
    source: 'rules',
    field: 'pageContent.contact',
    fieldLabel: 'Contact',
    currentValue: '(empty)',
    suggestedValue: 'Reach us anytime.',
    reason: 'Missing intro',
  };
  const next = applyAcceptedAnswerFixes(state, [objectFix, plainFix], {
    pc1: 'accepted',
    pc2: 'accepted',
  });
  assert.equal(next.pageContent?.about?.intro, 'We bake daily.');
  assert.equal(next.pageContent?.contact?.intro, 'Reach us anytime.');
  assert.equal(next.aboutContent, 'We bake daily.');
});

test('applyAcceptedAnswerFixes sets aboutContent when about page intro fix is accepted', () => {
  const state: OnboardingState = {
    phase: 'answer_review',
    pageContent: {
      about: { title: 'About', heading: 'About us', intro: 'Old intro' },
    },
  };
  const fix: AnswerFixProposal = {
    id: 'about1',
    source: 'rules',
    field: 'pageContent.about',
    fieldLabel: 'About',
    currentValue: 'Old intro',
    suggestedValue: JSON.stringify({
      title: 'About',
      heading: 'About us',
      intro: 'Fresh intro for launch.',
    }),
    reason: 'Improve',
  };
  const next = applyAcceptedAnswerFixes(state, [fix], { about1: 'accepted' });
  assert.equal(next.aboutContent, 'Fresh intro for launch.');
});