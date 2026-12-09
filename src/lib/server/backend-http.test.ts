import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BACKEND_COMPANY_CURRENT_PATH,
  backendHttpErrorMessage,
  isHtmlResponseBody,
  readBackendErrorMessage,
} from './backend-http';

describe('backend-http', () => {
  it('formats plain backend errors without HTML bodies', () => {
    assert.equal(
      backendHttpErrorMessage(404, '/auth/user/'),
      'Backend returned 404 for /auth/user/.'
    );
    assert.equal(
      backendHttpErrorMessage(502, BACKEND_COMPANY_CURRENT_PATH),
      `Backend returned 502 for ${BACKEND_COMPANY_CURRENT_PATH}.`
    );
  });

  it('detects HTML error pages', () => {
    assert.ok(isHtmlResponseBody('<!doctype html><title>Not Found</title>'));
    assert.ok(!isHtmlResponseBody('{"detail":"nope"}'));
  });

  it('readBackendErrorMessage prefers JSON detail over HTML', async () => {
    const res = new Response('<!doctype html>', { status: 404 });
    const msg = await readBackendErrorMessage(res, '/auth/user/');
    assert.equal(msg, 'Backend returned 404 for /auth/user/.');
  });
});