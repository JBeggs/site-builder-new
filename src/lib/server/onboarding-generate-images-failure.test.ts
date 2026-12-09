import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { imageGenerationFailurePayload } from './onboarding-generate-images-shared';
import type { OnboardingState } from '@/lib/onboarding/types';

describe('imageGenerationFailurePayload', () => {
  it('includes publicErrorCode for logs and omits client debug by default', () => {
    const state = { phase: 'logo' } as OnboardingState;
    const payload = imageGenerationFailurePayload('logo', state, 'image_api_key_missing');
    assert.equal(payload.publicErrorCode, 'missing_config');
    assert.equal(payload.showDebugErrors, false);
    assert.equal(payload.state?.imageGenerationError?.debug, undefined);
    assert.equal(payload.debugError, undefined);
  });
});