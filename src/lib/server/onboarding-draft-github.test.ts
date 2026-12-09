import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { githubDraftPathForSession } from './onboarding-draft-github';

describe('onboarding draft github paths', () => {
  it('uses per-session path under onboarding-drafts/', () => {
    const a = githubDraftPathForSession('session-a');
    const b = githubDraftPathForSession('session-b');
    assert.match(a, /^onboarding-drafts\/[a-f0-9]+\.json$/);
    assert.notEqual(a, b);
  });
});