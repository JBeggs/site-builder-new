import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { authenticateOnboardingOwner } from './onboarding-auth';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { MOCK_SUPERUSER_EMAIL, mockBackend } from './mock-backend';
import { serverLaunchTenantCompany } from './backend-server';

describe('authenticateOnboardingOwner superuser tenant launch', () => {
  const prevMock = process.env.MOCK_API;
  const prevPublic = process.env.NEXT_PUBLIC_MOCK_API;
  const prevSecret = process.env.SITE_BUILDER_REGISTRATION_SECRET;

  beforeEach(() => {
    process.env.MOCK_API = 'true';
    process.env.NEXT_PUBLIC_MOCK_API = 'true';
    process.env.SITE_BUILDER_REGISTRATION_SECRET = 'test-secret';
    mockBackend.resetForTests();
  });

  afterEach(() => {
    mockBackend.resetForTests();
    if (prevMock === undefined) delete process.env.MOCK_API;
    else process.env.MOCK_API = prevMock;
    if (prevPublic === undefined) delete process.env.NEXT_PUBLIC_MOCK_API;
    else process.env.NEXT_PUBLIC_MOCK_API = prevPublic;
    if (prevSecret === undefined) delete process.env.SITE_BUILDER_REGISTRATION_SECRET;
    else process.env.SITE_BUILDER_REGISTRATION_SECRET = prevSecret;
  });

  it('registered superuser without login company calls companies/launch then provisions', async () => {
    const auth = await authenticateOnboardingOwner({
      ...emptyOnboardingState(),
      email: MOCK_SUPERUSER_EMAIL,
      password: 'SuperPass1!',
      companyName: 'Superuser Bakery',
      contactEmail: 'hello@super.test',
    });
    assert.equal(auth.accessToken, 'mock-superuser');
    assert.ok(auth.companyId);
    assert.equal(auth.resumed, false);
  });

  it('resumes via login when tenant already launched', async () => {
    await authenticateOnboardingOwner({
      ...emptyOnboardingState(),
      email: MOCK_SUPERUSER_EMAIL,
      password: 'SuperPass1!',
      companyName: 'Superuser Bakery',
    });
    const again = await authenticateOnboardingOwner({
      ...emptyOnboardingState(),
      email: MOCK_SUPERUSER_EMAIL,
      password: 'SuperPass1!',
      companyName: 'Superuser Bakery',
    });
    assert.equal(again.accessToken, 'mock-superuser');
    assert.ok(again.companyId);
    assert.equal(again.resumed, true);
  });

  it('launch endpoint rejects missing site-builder secret', async () => {
    delete process.env.SITE_BUILDER_REGISTRATION_SECRET;
    await assert.rejects(
      () =>
        serverLaunchTenantCompany('mock-superuser', {
          companyName: 'X',
          companyEmail: 'x@test.com',
        }),
      (err: unknown) => {
        assert.ok(err && typeof err === 'object' && 'status' in err);
        assert.equal((err as { status?: number }).status, 403);
        return true;
      }
    );
  });
});