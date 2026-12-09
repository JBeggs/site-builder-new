import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { attachOnboardingResponseMeta } from './onboarding-api-response';

describe('attachOnboardingResponseMeta', () => {
  afterEach(() => {
    delete process.env.SHOW_DEBUG_ERRORS;
  });

  it('omits debugError when SHOW_DEBUG_ERRORS is unset', () => {
    const body = attachOnboardingResponseMeta({ ok: false }, {
      httpStatus: 500,
      code: 'test',
      message: 'secret token=abc123',
    });
    assert.equal(body.showDebugErrors, false);
    assert.equal(body.debugError, undefined);
  });

  it('debugError.message reflects the thrown error when SHOW_DEBUG_ERRORS=true', () => {
    process.env.SHOW_DEBUG_ERRORS = 'true';
    const body = attachOnboardingResponseMeta(
      { ok: false, error: 'Could not clear onboarding draft.' },
      { httpStatus: 503, code: 'draft_clear_failed' },
      new Error('boom')
    );
    assert.equal(body.showDebugErrors, true);
    assert.match(body.debugError?.message ?? '', /boom/);
  });

  it('includes sanitized debugError when SHOW_DEBUG_ERRORS=true', () => {
    process.env.SHOW_DEBUG_ERRORS = 'true';
    const body = attachOnboardingResponseMeta({ ok: false }, {
      httpStatus: 413,
      code: 'image_request_too_large',
      message: 'Bearer sk_test_abcdefghijklmnop',
    });
    assert.equal(body.showDebugErrors, true);
    assert.equal(body.debugError?.httpStatus, 413);
    assert.equal(body.debugError?.code, 'image_request_too_large');
    assert.match(body.debugError?.message ?? '', /\[redacted\]/);
  });
});