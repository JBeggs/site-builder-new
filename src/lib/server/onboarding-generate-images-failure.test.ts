import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { imageGenerationFailurePayload } from './onboarding-generate-images-shared';
import type { OnboardingState } from '@/lib/onboarding/types';

describe('imageGenerationFailurePayload', () => {
  it('includes publicErrorCode for UI', () => {
    const state = { phase: 'logo' } as OnboardingState;
    const payload = imageGenerationFailurePayload('logo', state, 'image_api_key_missing');
    assert.equal(payload.publicErrorCode, 'missing_config');
    assert.equal(payload.state?.imageGenerationError?.publicCode, 'missing_config');
  });
});