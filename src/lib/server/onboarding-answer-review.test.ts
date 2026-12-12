import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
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

  it('throws when AI is not configured (no silent rules-only path)', async () => {
    delete process.env.AI_API_KEY;
    await assert.rejects(
      () => buildAnswerReviewProposals(badEmailState),
      /AI_API_KEY/
    );
  });

  it('throws when the AI call fails (no silent rules-only fallback)', async () => {
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_MODEL = 'test-model';
    globalThis.fetch = (async () => ({
      ok: false,
      text: async () => '',
    })) as typeof fetch;

    await assert.rejects(() => buildAnswerReviewProposals(badEmailState));
  });

  it('merges rule checks with AI fixes when the provider succeeds', async () => {
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_MODEL = 'test-model';
    globalThis.fetch = (async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                fixes: [
                  {
                    field: 'whatYouSell',
                    fieldLabel: 'What you sell',
                    currentValue: 'widgets',
                    suggestedValue: 'quality widgets',
                    reason: 'Clarity',
                  },
                ],
              }),
            },
          },
        ],
      }),
    })) as typeof fetch;

    const result = await buildAnswerReviewProposals(badEmailState);
    assert.equal(result.aiStatus, 'ok');
    assert.ok(result.proposals.some((p) => p.field === 'email' || p.field === 'contactEmail'));
    assert.ok(result.proposals.some((p) => p.suggestedValue === 'quality widgets'));
  });
});