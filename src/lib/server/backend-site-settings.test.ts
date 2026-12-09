import assert from 'node:assert/strict';
import { describe, it, before, after } from 'node:test';
import {
  loadOwnerOverlayFromBackend,
  saveOwnerOverlayToBackend,
  BACKEND_NEWS_SITE_SETTINGS_PATH,
} from './backend-site-settings';
import { backendHttpErrorMessage } from './backend-http';

describe('backend site settings overlay', () => {
  const prevMock = process.env.MOCK_API;

  before(() => {
    process.env.MOCK_API = '1';
  });

  after(() => {
    if (prevMock === undefined) delete process.env.MOCK_API;
    else process.env.MOCK_API = prevMock;
  });

  it('round-trips owner overlay in mock backend', async () => {
    const companyId = '00000000-0000-4000-8000-000000000101';
    await saveOwnerOverlayToBackend({
      accessToken: 'mock-access',
      companyId,
      overlay: { featureConsent: { newsletter_signup: true } },
    });
    const loaded = await loadOwnerOverlayFromBackend(companyId);
    assert.equal(loaded?.featureConsent?.newsletter_signup, true);
    assert.ok(loaded?.version);
  });

  it('formats save errors for owners', () => {
    assert.equal(
      backendHttpErrorMessage(403, BACKEND_NEWS_SITE_SETTINGS_PATH),
      'Backend returned 403 for /news/site-settings/.'
    );
  });
});