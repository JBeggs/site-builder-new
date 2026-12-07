import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { buildAnswerReviewProposals } from './onboarding-answer-review';
import { emptyOnboardingState } from '@/lib/onboarding/types';

const badEmailState = {
  ...emptyOnboardingState(),
  companyName: 'Acme',
  email: 'not-an-email',
  contactEmail: 'also-bad',
  contactPhone: '123',
  whatYouSell: 'widgets',
};

describe('onboarding answer review', () => {
  const savedKey = process.env.AI_API_KEY;
  const savedFetch = globalThis.fetch;

  afterEach(() => {
    if (savedKey === undefined) delete process.env.AI_API_KEY;
    else process.env.AI_API_KEY = savedKey;
    globalThis.fetch = savedFetch;
  });

  it('returns rule-based proposals without an AI key', async () => {
    delete process.env.AI_API_KEY;
    const result = await buildAnswerReviewProposals(badEmailState);
    assert.equal(result.aiStatus, 'none');
    assert.ok(result.proposals.length > 0);
    assert.ok(result.proposals.every((p) => p.source !== 'ai' || p.id.startsWith('ai-')));
    assert.ok(result.proposals.some((p) => p.field === 'email' || p.field === 'contactEmail'));
  });

  it('still returns rule proposals when the AI call fails', async () => {
    process.env.AI_API_KEY = 'test-key';
    globalThis.fetch = (async () => ({
      ok: false,
      text: async () => '',
    })) as typeof fetch;

    const result = await buildAnswerReviewProposals(badEmailState);
    assert.equal(result.aiStatus, 'failed');
    assert.ok(result.proposals.length > 0);
  });
});