import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { authenticateOnboardingOwner } from './onboarding-auth';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { MOCK_SUPERUSER_EMAIL } from './mock-backend';

describe('authenticateOnboardingOwner superuser without company', () => {
  const prevMock = process.env.MOCK_API;
  const prevPublic = process.env.NEXT_PUBLIC_MOCK_API;
  const prevSecret = process.env.SITE_BUILDER_REGISTRATION_SECRET;

  beforeEach(() => {
    process.env.MOCK_API = 'true';
    process.env.NEXT_PUBLIC_MOCK_API = 'true';
    process.env.SITE_BUILDER_REGISTRATION_SECRET = 'test-secret';
  });

  afterEach(() => {
    if (prevMock === undefined) delete process.env.MOCK_API;
    else process.env.MOCK_API = prevMock;
    if (prevPublic === undefined) delete process.env.NEXT_PUBLIC_MOCK_API;
    else process.env.NEXT_PUBLIC_MOCK_API = prevPublic;
    if (prevSecret === undefined) delete process.env.SITE_BUILDER_REGISTRATION_SECRET;
    else process.env.SITE_BUILDER_REGISTRATION_SECRET = prevSecret;
  });

  it('rejects superuser login with no company on launch', async () => {
    await assert.rejects(
      () =>
        authenticateOnboardingOwner({
          ...emptyOnboardingState(),
          email: MOCK_SUPERUSER_EMAIL,
          password: 'SuperPass1!',
          companyName: 'Should Not Launch',
        }),
      (err: unknown) => {
        assert.ok(err && typeof err === 'object' && 'code' in err);
        assert.equal((err as { code?: string }).code, 'company_context_required');
        return true;
      }
    );
  });
});