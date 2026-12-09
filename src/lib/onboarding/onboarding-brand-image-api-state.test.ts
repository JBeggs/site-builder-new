import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import { stateForBrandImageApiRequest } from './onboarding-brand-image-api-state';

describe('stateForBrandImageApiRequest', () => {
  it('strips large image blobs from generate-images POST body', () => {
    const huge = `data:image/png;base64,${'A'.repeat(80_000)}`;
    const slim = stateForBrandImageApiRequest({
      ...emptyOnboardingState(),
      phase: 'logo',
      companyName: 'Shop',
      generatedLogoCandidates: [huge, huge],
      logoDataUrl: huge,
    });
    assert.equal(slim.generatedLogoCandidates, undefined);
    assert.equal(slim.logoDataUrl, undefined);
    assert.equal(slim.companyName, 'Shop');
    assert.ok(JSON.stringify(slim).length < 5_000);
  });
});